const { z } = require('zod');
const prisma = require('../lib/prisma');
const { enrichWithOverdue } = require('../services/overdue');

const settingsSchema = z.object({
  overdueThresholdDays: z.number().int().min(1).max(365).optional(),
  societyName: z.string().min(2).max(100).optional(),
  contactEmail: z.string().email().nullable().optional(),
  defaultPriority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
});

// GET /api/admin/dashboard
async function getDashboard(req, res, next) {
  try {
    const settings = await prisma.societySettings.findUnique({ where: { id: 1 } });
    const threshold = settings?.overdueThresholdDays ?? 3;

    const [
      totalComplaints,
      openComplaints,
      inProgressComplaints,
      resolvedComplaints,
      recentHistory,
      allActiveComplaints,
    ] = await Promise.all([
      prisma.complaint.count(),
      prisma.complaint.count({ where: { status: 'OPEN' } }),
      prisma.complaint.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.complaint.count({ where: { status: 'RESOLVED' } }),
      prisma.complaintHistory.findMany({
        orderBy: { timestamp: 'desc' },
        take: 8,
        include: {
          complaint: { select: { id: true, category: true } },
          actor: { select: { name: true, role: true } },
        },
      }),
      prisma.complaint.findMany({
        where: { status: { not: 'RESOLVED' } },
        select: {
          id: true, status: true, priority: true,
          createdAt: true, category: true,
          resident: { select: { name: true, apartmentNumber: true } },
        },
      }),
    ]);

    // Category breakdown
    const categoryBreakdown = await prisma.complaint.groupBy({
      by: ['category'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    // Overdue computation
    const enriched = enrichWithOverdue(allActiveComplaints, threshold);
    const overdueComplaints = enriched.filter((c) => c.overdue);
    const highPriorityOverdue = overdueComplaints.filter((c) => c.priority === 'HIGH');

    const oldestUnresolved = enriched.length > 0
      ? enriched.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))[0]
      : null;

    // Recurring issues detection
    // A recurring issue: same category with 3+ complaints in the last 14 days
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const recentByCategory = await prisma.complaint.groupBy({
      by: ['category'],
      where: { createdAt: { gte: fourteenDaysAgo } },
      _count: { id: true },
      having: { id: { _count: { gte: 3 } } },
    });

    const recurringIssues = recentByCategory.map((r) => ({
      category: r.category,
      count: r._count.id,
      period: '14 days',
    }));

    // Insights
    const insights = [];
    if (categoryBreakdown.length > 0) {
      insights.push(`${categoryBreakdown[0].category} accounts for the highest complaint volume.`);
    }
    if (overdueComplaints.length > 0) {
      insights.push(`${overdueComplaints.length} complaint${overdueComplaints.length > 1 ? 's have' : ' has'} exceeded the configured ${threshold}-day threshold.`);
    }

    res.json({
      summary: {
        total: totalComplaints,
        open: openComplaints,
        inProgress: inProgressComplaints,
        resolved: resolvedComplaints,
        overdue: overdueComplaints.length,
        highPriorityOverdue: highPriorityOverdue.length,
      },
      categoryBreakdown: categoryBreakdown.map((c) => ({
        category: c.category,
        count: c._count.id,
      })),
      overdueDetails: {
        total: overdueComplaints.length,
        highPriority: highPriorityOverdue.length,
        oldestUnresolved,
      },
      recentActivity: recentHistory,
      recurringIssues,
      insights,
      threshold,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/analytics
async function getAnalytics(req, res, next) {
  try {
    // Resolution time by category
    const resolved = await prisma.complaint.findMany({
      where: { status: 'RESOLVED', resolvedAt: { not: null } },
      select: { category: true, createdAt: true, resolvedAt: true },
    });

    const resolutionByCategory = {};
    for (const c of resolved) {
      if (!resolutionByCategory[c.category]) {
        resolutionByCategory[c.category] = { total: 0, count: 0 };
      }
      const days = (new Date(c.resolvedAt) - new Date(c.createdAt)) / (1000 * 60 * 60 * 24);
      resolutionByCategory[c.category].total += days;
      resolutionByCategory[c.category].count += 1;
    }

    const avgResolutionTime = Object.entries(resolutionByCategory).map(([category, data]) => ({
      category,
      avgDays: Math.round((data.total / data.count) * 10) / 10,
      count: data.count,
    })).sort((a, b) => b.avgDays - a.avgDays);

    // Monthly complaints for last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const recentComplaints = await prisma.complaint.findMany({
      where: { createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true, status: true },
    });

    const monthlyBreakdown = {};
    for (const c of recentComplaints) {
      const month = new Date(c.createdAt).toISOString().slice(0, 7); // YYYY-MM
      if (!monthlyBreakdown[month]) monthlyBreakdown[month] = { total: 0, resolved: 0 };
      monthlyBreakdown[month].total += 1;
      if (c.status === 'RESOLVED') monthlyBreakdown[month].resolved += 1;
    }

    const monthlyData = Object.entries(monthlyBreakdown)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({ month, ...data }));

    res.json({ avgResolutionTime, monthlyData });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/settings
async function getSettings(req, res, next) {
  try {
    let settings = await prisma.societySettings.findUnique({ where: { id: 1 } });
    if (!settings) {
      settings = await prisma.societySettings.create({
        data: { id: 1 },
      });
    }
    res.json(settings);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/settings
async function updateSettings(req, res, next) {
  try {
    const data = settingsSchema.parse(req.body);

    const settings = await prisma.societySettings.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    });

    res.json(settings);
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard, getAnalytics, getSettings, updateSettings };
