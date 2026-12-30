import React from 'react';

export default function Badge({ variant = 'neutral', children, icon: Icon }) {
  return (
    <span className={`badge badge-${variant}`}>
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

export function getStatusVariant(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'completed' || s === 'confirmed' || s === 'approved' || s === 'paid') return 'success';
  if (s === 'in progress' || s === 'in_progress') return 'info';
  if (s === 'pending') return 'warning';
  if (s === 'rejected' || s === 'declined' || s === 'cancelled') return 'danger';
  return 'neutral';
}

export function getPriorityVariant(priority) {
  const p = String(priority || '').toLowerCase();
  if (p === 'high') return 'danger';
  if (p === 'medium') return 'warning';
  if (p === 'low') return 'info';
  return 'neutral';
}
