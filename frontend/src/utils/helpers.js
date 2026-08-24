/**
 * Shared utility functions
 */

import { format, formatDistanceToNow, differenceInDays } from 'date-fns';

export function formatDate(dateStr) {
  if (!dateStr) return '--';
  return format(new Date(dateStr), 'd MMM yyyy · HH:mm');
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '--';
  return format(new Date(dateStr), 'd MMM yyyy');
}

export function formatRelative(dateStr) {
  if (!dateStr) return '--';
  return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
}

export function formatOverdueDays(days) {
  if (!days || days <= 0) return '';
  if (days === 1) return '1 day overdue';
  return `${days} days overdue`;
}

export function statusLabel(status) {
  const map = { OPEN: 'Open', IN_PROGRESS: 'In Progress', RESOLVED: 'Resolved' };
  return map[status] || status;
}

export function statusClass(status) {
  const map = {
    OPEN: 'status-pill--open',
    IN_PROGRESS: 'status-pill--in-progress',
    RESOLVED: 'status-pill--resolved',
  };
  return `status-pill ${map[status] || ''}`;
}

export function priorityClass(priority) {
  const map = {
    HIGH: 'priority-badge--high',
    MEDIUM: 'priority-badge--medium',
    LOW: 'priority-badge--low',
  };
  return `priority-badge ${map[priority] || ''}`;
}

export function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export function extractApiError(err) {
  return err?.response?.data?.error || err?.message || 'Something went wrong';
}

export const CATEGORIES = [
  'Plumbing', 'Electrical', 'Water Supply', 'Lift / Elevator',
  'Cleaning', 'Security', 'Common Area', 'Parking',
  'Internet / Network', 'Structural', 'Other',
];
