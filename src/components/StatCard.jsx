import React from 'react';

const TONES = {
  indigo: { bg: 'rgba(99, 102, 241, 0.14)', color: '#a5b4fc', border: 'rgba(99, 102, 241, 0.25)' },
  emerald: { bg: 'rgba(16, 185, 129, 0.14)', color: '#34d399', border: 'rgba(16, 185, 129, 0.25)' },
  amber: { bg: 'rgba(245, 158, 11, 0.14)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.25)' },
  rose: { bg: 'rgba(239, 68, 68, 0.14)', color: '#f87171', border: 'rgba(239, 68, 68, 0.25)' },
  sky: { bg: 'rgba(56, 189, 248, 0.14)', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.25)' },
  violet: { bg: 'rgba(139, 92, 246, 0.14)', color: '#c4b5fd', border: 'rgba(139, 92, 246, 0.25)' },
};

export default function StatCard({ label, value, meta, icon: Icon, tone = 'indigo' }) {
  const palette = TONES[tone] || TONES.indigo;

  return (
    <div className="card card-hover stat-card">
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <div
            className="stat-icon"
            style={{
              background: palette.bg,
              color: palette.color,
              border: `1px solid ${palette.border}`,
            }}
          >
            <Icon size={18} />
          </div>
        )}
      </div>
      <div className="stat-value tabular-nums">{value}</div>
      {meta && <div className="stat-meta">{meta}</div>}
    </div>
  );
}
