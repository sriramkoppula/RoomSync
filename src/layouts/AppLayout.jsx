import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Home,
  Receipt,
  CheckSquare,
  ArrowLeftRight,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useHousehold } from '../hooks/useHousehold';
import { useToast } from '../hooks/useToast';
import { getEntityId, getInitials, getUserDisplayName, getUserEmail } from '../utils/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/households', label: 'Households', icon: Home },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/settlements', label: 'Settlements', icon: ArrowLeftRight },
];

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/households': 'Households',
  '/expenses': 'Expenses',
  '/tasks': 'Tasks',
  '/settlements': 'Settlements & Payments',
};

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { households, activeHousehold, activeHouseholdId, selectHousehold } = useHousehold();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const currentTitle = ROUTE_TITLES[location.pathname] || 'Overview';
  const displayName = getUserDisplayName(user);
  const email = getUserEmail(user);

  const handleLogout = async () => {
    await logout();
    toast.info('You have been signed out.', 'Signed Out');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <div className="brand-logo">
              <Sparkles size={18} />
            </div>
            <div>
              <div className="brand-name">RoomSync</div>
              <div className="brand-tag">Shared Living</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-household">
          <label htmlFor="household-switcher" className="household-switcher-label">
            Active Household
          </label>
          <select
            id="household-switcher"
            className="form-select"
            value={activeHouseholdId}
            onChange={(e) => selectHousehold(e.target.value)}
            disabled={households.length === 0}
            style={{ fontSize: 13, padding: '8px 10px' }}
          >
            {households.length === 0 ? (
              <option value="">No households yet</option>
            ) : (
              households.map((h) => (
                <option key={getEntityId(h)} value={getEntityId(h)}>
                  {h.name || 'Unnamed Household'}
                </option>
              ))
            )}
          </select>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="nav-section-label">Workspace</span>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar avatar-sm">{getInitials(displayName)}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name truncate">{displayName}</div>
              {email && <div className="sidebar-user-email truncate">{email}</div>}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-block"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-breadcrumb-root">
                {activeHousehold?.name || 'RoomSync'}
              </span>
              <ChevronRight size={14} className="text-muted" />
              <span className="topbar-breadcrumb-current truncate">{currentTitle}</span>
            </div>
          </div>

          <div className="topbar-right">
            {activeHousehold?.inviteCode && (
              <span className="badge badge-primary" title="Household invite code">
                Code: {activeHousehold.inviteCode}
              </span>
            )}
            <div className="avatar avatar-sm" title={displayName}>
              {getInitials(displayName)}
            </div>
          </div>
        </header>

        <main className="app-content animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
