/**
 * Overdue detection service
 *
 * A complaint is overdue if:
 *   - Its status is NOT RESOLVED
 *   - The time since createdAt exceeds the configured overdueThresholdDays
 *
 * This is always derived from timestamps + configuration, never a stored boolean.
 */

/**
 * Compute overdue state for a single complaint
 * @param {object} complaint - Complaint record with createdAt and status
 * @param {number} thresholdDays - Overdue threshold in days
 * @returns {{ overdue: boolean, overdueSince: Date|null, overdueDays: number }}
 */
function computeOverdue(complaint, thresholdDays) {
  if (complaint.status === 'RESOLVED') {
    return { overdue: false, overdueSince: null, overdueDays: 0 };
  }

  const now = new Date();
  const createdAt = new Date(complaint.createdAt);
  const thresholdMs = thresholdDays * 24 * 60 * 60 * 1000;
  const ageMs = now - createdAt;

  if (ageMs > thresholdMs) {
    const overdueMs = ageMs - thresholdMs;
    const overdueAt = new Date(createdAt.getTime() + thresholdMs);
    const overdueDays = Math.floor(overdueMs / (24 * 60 * 60 * 1000));
    return { overdue: true, overdueSince: overdueAt, overdueDays };
  }

  return { overdue: false, overdueSince: null, overdueDays: 0 };
}

/**
 * Enrich an array of complaints with overdue fields
 * @param {object[]} complaints
 * @param {number} thresholdDays
 * @returns {object[]} Enriched complaints
 */
function enrichWithOverdue(complaints, thresholdDays) {
  return complaints.map((complaint) => {
    const { overdue, overdueSince, overdueDays } = computeOverdue(complaint, thresholdDays);
    return { ...complaint, overdue, overdueSince, overdueDays };
  });
}

/**
 * Sort complaints by operational priority:
 *  1. Overdue + HIGH priority
 *  2. Overdue
 *  3. HIGH priority active
 *  4. Other active
 *  5. Resolved
 */
function sortByOperationalPriority(complaints) {
  const priorityWeight = { HIGH: 3, MEDIUM: 2, LOW: 1 };

  return [...complaints].sort((a, b) => {
    // Resolved goes last
    const aResolved = a.status === 'RESOLVED';
    const bResolved = b.status === 'RESOLVED';
    if (aResolved && !bResolved) return 1;
    if (!aResolved && bResolved) return -1;

    // Overdue sorting
    if (a.overdue && !b.overdue) return -1;
    if (!a.overdue && b.overdue) return 1;

    // Priority sorting
    const aPriority = priorityWeight[a.priority] || 0;
    const bPriority = priorityWeight[b.priority] || 0;
    if (bPriority !== aPriority) return bPriority - aPriority;

    // Overdue days (more overdue = higher up)
    if (a.overdueDays !== b.overdueDays) return b.overdueDays - a.overdueDays;

    // Oldest unresolved first
    return new Date(a.createdAt) - new Date(b.createdAt);
  });
}

module.exports = { computeOverdue, enrichWithOverdue, sortByOperationalPriority };
