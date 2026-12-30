export const CURRENCY_SYMBOL = '₹';

export function formatCurrency(amount) {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return `${CURRENCY_SYMBOL}0.00`;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(num));
  return `${num < 0 ? '-' : ''}${CURRENCY_SYMBOL}${formatted}`;
}

export function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
}

export function formatDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
}

export function getInitials(name = '') {
  const cleaned = String(name).trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getEntityId(entity) {
  if (!entity) return '';
  if (typeof entity === 'string') return entity;
  return entity._id || entity.id || entity.userId || '';
}

export function getUserDisplayName(user) {
  if (!user) return 'Roommate';
  if (typeof user === 'string') return user;
  return user.name || user.fullName || user.username || user.email?.split('@')[0] || 'Roommate';
}

export function getUserEmail(user) {
  if (!user || typeof user === 'string') return '';
  return user.email || '';
}

export function toArray(value, fallbackKey) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    if (fallbackKey && Array.isArray(value[fallbackKey])) return value[fallbackKey];
    const arrayKey = Object.keys(value).find((k) => Array.isArray(value[k]));
    if (arrayKey) return value[arrayKey];
  }
  return [];
}

export function normalizeStatus(value) {
  const raw = String(value || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (raw === 'in progress') return 'In Progress';
  if (raw === 'completed' || raw === 'done') return 'Completed';
  if (raw === 'pending') return 'Pending';
  if (raw === 'confirmed' || raw === 'approved' || raw === 'paid') return 'Confirmed';
  if (raw === 'rejected' || raw === 'declined' || raw === 'cancelled') return 'Rejected';
  return value || 'Pending';
}

export function normalizePriority(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'high') return 'High';
  if (raw === 'low') return 'Low';
  return 'Medium';
}

export function normalizeCategory(value) {
  const raw = String(value || '').trim().toLowerCase();
  return raw || 'other';
}

export function formatCategoryLabel(value) {
  const normalized = normalizeCategory(value);
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export function formatPaymentMethodLabel(value) {
  const raw = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (raw === 'upi') return 'UPI';
  if (raw === 'bank_transfer') return 'Bank Transfer';
  if (raw === 'cash') return 'Cash';
  if (raw === 'other' || !raw) return 'Other';
  return raw
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function toBackendTaskStatus(value) {
  const raw = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (raw === 'in_progress' || raw === 'inprogress') return 'in_progress';
  if (raw === 'completed' || raw === 'done') return 'completed';
  return 'pending';
}

export function toBackendPriority(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'high') return 'high';
  if (raw === 'low') return 'low';
  return 'medium';
}

export function resolveMemberName(userOrId, members = []) {
  if (!userOrId) return 'Roommate';
  if (typeof userOrId === 'object') {
    return getUserDisplayName(userOrId);
  }
  const targetId = String(userOrId);
  const found = members.find((m) => {
    const u = m.user || m;
    return String(getEntityId(u)) === targetId;
  });
  if (found) return getUserDisplayName(found.user || found);
  return targetId;
}
