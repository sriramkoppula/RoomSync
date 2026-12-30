import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowRight } from 'lucide-react';
import EmptyState from './EmptyState';

export default function NoHouseholdPrompt({ title = 'No active household selected', description }) {
  return (
    <div className="card">
      <EmptyState
        icon={Home}
        title={title}
        description={
          description ||
          'Create a new household or join an existing one with an invite code to track shared expenses, assign tasks, and manage settlements.'
        }
        action={
          <Link to="/households" className="btn btn-primary">
            Manage Households
            <ArrowRight size={16} />
          </Link>
        }
      />
    </div>
  );
}
