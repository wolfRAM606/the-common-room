const { z } = require('zod');
const prisma = require('../lib/prisma');
const { enrichWithOverdue, sortByOperationalPriority } = require('../services/overdue');
const { sendComplaintStatusUpdate } = require('../services/email');
const { createError } = require('../middleware/errorHandler');

const CATEGORIES = [
  'Plumbing', 'Electrical', 'Water Supply', 'Lift / Elevator',
  'Cleaning', 'Security', 'Common Area', 'Parking',
  'Internet / Network', 'Structural', 'Other',
];

const VALID_TRANSITIONS = {
  OPEN: ['IN_PROGRESS'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED: [], // No transitions out of resolved via normal flow
};

const createComplaintSchema = z.object({
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Invalid category' }) }),
  description: z.string().min(10, 'Description must be at least 10 characters').max(2000),
});

const updateStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
  note: z.string().max(500).optional(),
});

const updatePrioritySchema = z.object({
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
});

/**
 * Generate next TCR-XXXX complaint ID
 */
async function generateComplaintId() {
  const count = await prisma.complaint.count();
  const num = String(count + 1).padStart(4, '0');
  return `TCR-${num}`;
}

/**
 * Get the current overdue threshold from settings
 */
async function getThreshold() {
  const settings = await prisma.societySettings.findUnique({ where: { id: 1 } });
  return settings?.overdueThresholdDays ?? 3;
}

// POST /api/complaints
async function createComplaint(req, res, next) {
  try {
    const data = createComplaintSchema.parse(req.body);
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const id = await generateComplaintId();

    const complaint = await prisma.$transaction(async (tx) => {
      const c = await tx.complaint.create({
        data: {
          id,
          residentId: req.user.id,
          category: data.category,
          description: data.description,
          photoUrl,
          status: 'OPEN',
          priority: 'LOW',
        },
      });

      // Create initial history record
      await tx.complaintHistory.create({
        data: {
          complaintId: c.id,
          previousStatus: null,
          newStatus: 'OPEN',
          actorId: req.user.id,
          actorRole: 'RESIDENT',
          note: 'Complaint submitted',
        },
      });

      return c;
    });

    res.status(201).json(complaint);
  } catch (err) {
    next(err);
  }
}

// GET /api/complaints
async function listComplaints(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const {
      status, category, priority, overdue,
      search, sort = 'newest', page = 1, limit = 20,
    } = req.query;

    const where = {};

    // Residents only see their own complaints
    if (!isAdmin) {
      where.residentId = req.user.id;
    }

    if (status) where.status = status;
    if (category) where.category = category;
    if (priority) where.priority = priority;

    // Search
    if (search) {
      where.OR = [
        { id: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { resident: { name: { contains: search, mode: 'insensitive' } } },
        { resident: { apartmentNumber: { contains: search, mode: 'insensitive' } } },
      ];
    }

    // Sort
    let orderBy;
    switch (sort) {
      case 'oldest': orderBy = { createdAt: 'asc' }; break;
      case 'priority': orderBy = { priority: 'desc' }; break;
      case 'updated': orderBy = { updatedAt: 'desc' }; break;
      default: orderBy = { createdAt: 'desc' }; // newest
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [complaints, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        orderBy,
        skip,
        take: parseInt(limit),
        include: {
          resident: {
            select: { id: true, name: true, email: true, apartmentNumber: true },
          },
        },
      }),
      prisma.complaint.count({ where }),
    ]);

    const threshold = await getThreshold();
    let enriched = enrichWithOverdue(complaints, threshold);

    // Filter overdue if requested
    if (overdue === 'true') {
      enriched = enriched.filter((c) => c.overdue);
    }

    // Apply operational sort for admin
    if (isAdmin && sort === 'operational') {
      enriched = sortByOperationalPriority(enriched);
    }

    res.json({
      complaints: enriched,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/complaints/:id
async function getComplaint(req, res, next) {
  try {
    const { id } = req.params;
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        resident: {
          select: { id: true, name: true, email: true, apartmentNumber: true, phone: true },
        },
        history: {
          orderBy: { timestamp: 'asc' },
          include: {
            actor: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    // Residents can only view their own complaints
    if (req.user.role === 'RESIDENT' && complaint.residentId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const threshold = await getThreshold();
    const { overdue, overdueSince, overdueDays } = require('../services/overdue').computeOverdue(complaint, threshold);

    res.json({ ...complaint, overdue, overdueSince, overdueDays });
  } catch (err) {
    next(err);
  }
}

// POST /api/complaints/:id/status  (Admin only)
async function updateStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, note } = updateStatusSchema.parse(req.body);

    const complaint = await prisma.complaint.findUnique({ where: { id } });
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    // Validate transition
    const allowed = VALID_TRANSITIONS[complaint.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        error: `Cannot transition from ${complaint.status} to ${status}`,
        allowedTransitions: allowed,
      });
    }

    const updatedComplaint = await prisma.$transaction(async (tx) => {
      const updated = await tx.complaint.update({
        where: { id },
        data: {
          status,
          resolvedAt: status === 'RESOLVED' ? new Date() : undefined,
        },
        include: {
          resident: { select: { id: true, name: true, email: true } },
        },
      });

      await tx.complaintHistory.create({
        data: {
          complaintId: id,
          previousStatus: complaint.status,
          newStatus: status,
          actorId: req.user.id,
          actorRole: 'ADMIN',
          note: note || null,
        },
      });

      return updated;
    });

    // Send email notification asynchronously (non-blocking)
    const admin = await prisma.user.findUnique({ where: { id: req.user.id } });
    setImmediate(() => {
      sendComplaintStatusUpdate({
        complaint: updatedComplaint,
        resident: updatedComplaint.resident,
        newStatus: status,
        note,
        adminName: admin?.name,
      });
    });

    const threshold = await getThreshold();
    const { overdue, overdueSince, overdueDays } = require('../services/overdue').computeOverdue(updatedComplaint, threshold);

    res.json({ ...updatedComplaint, overdue, overdueSince, overdueDays });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/complaints/:id  (Admin only — priority update)
async function updateComplaint(req, res, next) {
  try {
    const { id } = req.params;
    const data = updatePrioritySchema.parse(req.body);

    const complaint = await prisma.complaint.findUnique({ where: { id } });
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    const updated = await prisma.complaint.update({
      where: { id },
      data: { priority: data.priority },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

// GET /api/complaints/:id/history
async function getHistory(req, res, next) {
  try {
    const { id } = req.params;

    const complaint = await prisma.complaint.findUnique({ where: { id } });
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    if (req.user.role === 'RESIDENT' && complaint.residentId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const history = await prisma.complaintHistory.findMany({
      where: { complaintId: id },
      orderBy: { timestamp: 'asc' },
      include: {
        actor: { select: { id: true, name: true, role: true } },
      },
    });

    res.json(history);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createComplaint, listComplaints, getComplaint,
  updateStatus, updateComplaint, getHistory,
};
