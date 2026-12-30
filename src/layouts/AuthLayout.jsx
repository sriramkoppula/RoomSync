import React from 'react';
import { Sparkles, PieChart, CheckSquare, ArrowLeftRight } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: PieChart,
    title: 'Smart Expense Splitting',
    text: 'Equal, custom, and percentage splits with clear category breakdowns.',
  },
  {
    icon: CheckSquare,
    title: 'Shared Household Tasks',
    text: 'Assign chores, set priorities and due dates, and track completion.',
  },
  {
    icon: ArrowLeftRight,
    title: 'Simplified Settlements',
    text: 'See exact net balances and confirm manual roommate payments cleanly.',
  },
];

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <div className="brand-mark">
          <div className="brand-logo">
            <Sparkles size={18} />
          </div>
          <div>
            <div className="brand-name">RoomSync</div>
            <div className="brand-tag">Roommate Management</div>
          </div>
        </div>

        <div className="auth-hero-content">
          <h1>
            Manage shared living <span>without the friction.</span>
          </h1>
          <p>
            One clean workspace for roommates to track shared expenses, stay on top of household
            chores, and settle balances transparently.
          </p>

          <div className="auth-feature-list">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <div className="auth-feature-item" key={title}>
                <div className="auth-feature-icon">
                  <Icon size={17} />
                </div>
                <div>
                  <div className="font-semibold" style={{ fontSize: 13.5 }}>{title}</div>
                  <div className="text-sm text-secondary">{text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-muted">
          RoomSync • Internship Project Frontend
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card animate-fade-in">{children}</div>
      </section>
    </div>
  );
}
