const { z } = require('zod');
const prisma = require('../lib/prisma');
const { sendImportantNotice } = require('../services/email');

const createNoticeSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  content: z.string().min(10, 'Content must be at least 10 characters').max(5000),
  important: z.boolean().optional().default(false),
});

const updateNoticeSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  content: z.string().min(10).max(5000).optional(),
  important: z.boolean().optional(),
});

// GET /api/notices
async function listNotices(req, res, next) {
  try {
    const notices = await prisma.notice.findMany({
      orderBy: [
        { important: 'desc' },
        { createdAt: 'desc' },
      ],
      include: {
        author: { select: { id: true, name: true } },
      },
    });
    res.json(notices);
  } catch (err) {
    next(err);
  }
}

// POST /api/notices  (Admin only)
async function createNotice(req, res, next) {
  try {
    const data = createNoticeSchema.parse(req.body);

    const notice = await prisma.notice.create({
      data: {
        title: data.title,
        content: data.content,
        important: data.important,
        createdBy: req.user.id,
      },
      include: {
        author: { select: { id: true, name: true } },
      },
    });

    // If important, send emails to all residents (non-blocking)
    if (data.important) {
      setImmediate(async () => {
        try {
          const residents = await prisma.user.findMany({
            where: { role: 'RESIDENT' },
            select: { id: true, name: true, email: true },
          });

          for (const resident of residents) {
            await sendImportantNotice({ notice, resident });
          }
        } catch (err) {
          console.error('[Notice Email] Failed to send batch:', err.message);
        }
      });
    }

    res.status(201).json(notice);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/notices/:id  (Admin only)
async function updateNotice(req, res, next) {
  try {
    const { id } = req.params;
    const data = updateNoticeSchema.parse(req.body);

    const existing = await prisma.notice.findUnique({ where: { id: parseInt(id) } });
    if (!existing) return res.status(404).json({ error: 'Notice not found' });

    // If being marked important for the first time, send emails
    const becomingImportant = data.important === true && !existing.important;

    const notice = await prisma.notice.update({
      where: { id: parseInt(id) },
      data,
      include: { author: { select: { id: true, name: true } } },
    });

    if (becomingImportant) {
      setImmediate(async () => {
        try {
          const residents = await prisma.user.findMany({
            where: { role: 'RESIDENT' },
            select: { id: true, name: true, email: true },
          });
          for (const resident of residents) {
            await sendImportantNotice({ notice, resident });
          }
        } catch (err) {
          console.error('[Notice Email] Batch failed:', err.message);
        }
      });
    }

    res.json(notice);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/notices/:id  (Admin only)
async function deleteNotice(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.notice.findUnique({ where: { id: parseInt(id) } });
    if (!existing) return res.status(404).json({ error: 'Notice not found' });

    await prisma.notice.delete({ where: { id: parseInt(id) } });
    res.json({ message: 'Notice deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listNotices, createNotice, updateNotice, deleteNotice };
