import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Receipt,
  Wallet,
  Clock,
  CheckCircle2,
  ArrowLeftRight,
  RefreshCw,
  PieChart as PieChartIcon,
  Activity,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { dashboardService } from '../services/dashboardService';
import { useHousehold } from '../hooks/useHousehold';
import StatCard from '../components/StatCard';
import LoadingState from '../components/LoadingState';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import NoHouseholdPrompt from '../components/NoHouseholdPrompt';
import Badge from '../components/Badge';
import {
  formatCategoryLabel,
  formatCurrency,
  formatDate,
  getInitials,
  normalizeCategory,
  resolveMemberName,
} from '../utils/formatters';
import { CATEGORY_COLORS, CHART_COLORS } from '../utils/constants';

function DarkTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div
      style={{
        background: '#161b28',
        border: '1px solid rgba(148, 163, 184, 0.22)',
        borderRadius: 10,
        padding: '10px 14px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
      }}
    >
      <div className="text-sm font-semibold" style={{ color: '#f1f5f9' }}>
        {label || item.name}
      </div>
      <div className="text-sm tabular-nums" style={{ color: '#a5b4fc', marginTop: 2 }}>
        {formatCurrency(item.value)}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { activeHousehold, activeHouseholdId, members, loading: householdLoading, error: householdError, refreshHouseholds } =
    useHousehold();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [chartMode, setChartMode] = useState('pie');

  const loadDashboard = useCallback(async () => {
    if (!activeHouseholdId) {
      setDashboard(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await dashboardService.getOverview(activeHouseholdId);
      setDashboard(data);
    } catch (err) {
      setError(err.formattedMessage || 'Failed to load dashboard overview.');
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  }, [activeHouseholdId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (householdLoading) {
    return <LoadingState message="Loading your households..." />;
  }

  if (householdError && !activeHouseholdId) {
    return (
      <div className="flex-col gap-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Overview of your shared household activity.</p>
          </div>
        </div>
        <ErrorBanner title="Could not load households" message={householdError} onRetry={refreshHouseholds} />
      </div>
    );
  }

  if (!activeHouseholdId) {
    return (
      <div className="flex-col gap-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Create or join a household to unlock your dashboard.</p>
          </div>
        </div>
        <NoHouseholdPrompt />
      </div>
    );
  }

  // Safely read fields from backend dashboard response
  const householdName = dashboard?.householdName || dashboard?.household?.name || activeHousehold?.name || 'Household';
  const totalRoommates = dashboard?.totalRoommates ?? dashboard?.memberCount ?? dashboard?.membersCount ?? 0;
  const totalExpenses = dashboard?.totalExpenseRecords ?? dashboard?.expenseCount ?? 0;
  const totalExpenseAmount = dashboard?.totalExpenseAmount ?? dashboard?.totalExpenses ?? dashboard?.totalAmount ?? 0;
  const pendingTasks = dashboard?.pendingTasks ?? dashboard?.taskSummary?.pending ?? 0;
  const completedTasks = dashboard?.completedTasks ?? dashboard?.taskSummary?.completed ?? 0;
  const pendingSettlements = dashboard?.pendingSettlements ?? dashboard?.pendingPayments ?? dashboard?.settlementSummary?.pending ?? 0;

  const rawBalances = Array.isArray(dashboard?.balances)
    ? dashboard.balances
    : Array.isArray(dashboard?.netBalances)
      ? dashboard.netBalances
      : [];

  const rawCategories = Array.isArray(dashboard?.expensesByCategory)
    ? dashboard.expensesByCategory
    : Array.isArray(dashboard?.categoryBreakdown)
      ? dashboard.categoryBreakdown
      : dashboard?.categoryTotals && typeof dashboard.categoryTotals === 'object'
        ? Object.entries(dashboard.categoryTotals).map(([category, amount]) => ({ category, amount }))
        : [];

  const chartData = rawCategories
    .map((item, idx) => {
      const rawName = item.category || item.name || item._id || `category-${idx + 1}`;
      const key = normalizeCategory(rawName);
      return {
        key,
        name: formatCategoryLabel(rawName),
        value: Number(item.total ?? item.amount ?? item.value ?? 0),
      };
    })
    .filter((d) => d.value > 0);

  const recentActivities = Array.isArray(dashboard?.recentActivities)
    ? dashboard.recentActivities
    : Array.isArray(dashboard?.activities)
      ? dashboard.activities
      : [];

  return (
    <div className="flex-col gap-5">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">{householdName}</h1>
          <p className="page-subtitle">
            Real-time snapshot of shared expenses, tasks, and roommate balances.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spinner' : ''} />
            Refresh
          </button>
          <Link to="/expenses" className="btn btn-primary">
            Manage Expenses
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {error && (
        <ErrorBanner title="Dashboard data unavailable" message={error} onRetry={loadDashboard} />
      )}

      {loading && !dashboard ? (
        <LoadingState message="Fetching dashboard metrics..." />
      ) : (
        <>
          {/* Primary Metric Cards */}
          <div className="stats-grid">
            <StatCard
              label="Total Roommates"
              value={totalRoommates}
              meta="Active household members"
              icon={Users}
              tone="indigo"
            />
            <StatCard
              label="Total Expense Amount"
              value={formatCurrency(totalExpenseAmount)}
              meta={`${totalExpenses} recorded expense${totalExpenses === 1 ? '' : 's'}`}
              icon={Wallet}
              tone="emerald"
            />
            <StatCard
              label="Tasks Progress"
              value={`${completedTasks} / ${completedTasks + pendingTasks}`}
              meta={`${pendingTasks} pending · ${completedTasks} completed`}
              icon={CheckCircle2}
              tone="sky"
            />
            <StatCard
              label="Pending Settlements"
              value={pendingSettlements}
              meta="Awaiting payment confirmation"
              icon={ArrowLeftRight}
              tone="amber"
            />
          </div>

          {/* Secondary Compact Stats */}
          <div className="stats-grid-3">
            <StatCard
              label="Total Expenses"
              value={totalExpenses}
              meta="Logged in this household"
              icon={Receipt}
              tone="violet"
            />
            <StatCard
              label="Pending Tasks"
              value={pendingTasks}
              meta="Need roommate attention"
              icon={Clock}
              tone="amber"
            />
            <StatCard
              label="Completed Tasks"
              value={completedTasks}
              meta="Marked as done"
              icon={CheckCircle2}
              tone="emerald"
            />
          </div>

          {/* Charts & Balances */}
          <div className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Expenses by Category</h2>
                  <p className="card-subtitle">Distribution across shared household spending.</p>
                </div>
                <div className="tabs">
                  <button
                    type="button"
                    className={`tab-btn ${chartMode === 'pie' ? 'active' : ''}`}
                    onClick={() => setChartMode('pie')}
                  >
                    Pie
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${chartMode === 'bar' ? 'active' : ''}`}
                    onClick={() => setChartMode('bar')}
                  >
                    Bar
                  </button>
                </div>
              </div>

              {chartData.length === 0 ? (
                <EmptyState
                  icon={PieChartIcon}
                  title="No category data yet"
                  description="Add household expenses to visualize spending across Rent, Groceries, Utilities, and more."
                  action={
                    <Link to="/expenses" className="btn btn-secondary btn-sm">
                      Go to Expenses
                    </Link>
                  }
                />
              ) : (
                <>
                  <div style={{ width: '100%', height: 280 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      {chartMode === 'pie' ? (
                        <PieChart>
                          <Pie
                            data={chartData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={64}
                            outerRadius={104}
                            paddingAngle={3}
                            stroke="none"
                          >
                            {chartData.map((entry, idx) => (
                              <Cell
                                key={entry.key}
                                fill={CATEGORY_COLORS[entry.key] || CHART_COLORS[idx % CHART_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip content={<DarkTooltip />} />
                        </PieChart>
                      ) : (
                        <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                          <XAxis
                            dataKey="name"
                            tick={{ fill: '#94a3b8', fontSize: 12 }}
                            axisLine={{ stroke: 'rgba(148,163,184,0.16)' }}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fill: '#94a3b8', fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip content={<DarkTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
                          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                            {chartData.map((entry, idx) => (
                              <Cell
                                key={entry.key}
                                fill={CATEGORY_COLORS[entry.key] || CHART_COLORS[idx % CHART_COLORS.length]}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '10px 18px',
                      marginTop: 12,
                      paddingTop: 14,
                      borderTop: '1px solid var(--border-subtle)',
                    }}
                  >
                    {chartData.map((entry, idx) => (
                      <div key={entry.name} className="flex items-center gap-2 text-sm">
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 3,
                            background:
                              CATEGORY_COLORS[entry.key] || CHART_COLORS[idx % CHART_COLORS.length],
                          }}
                        />
                        <span className="text-secondary">{entry.name}</span>
                        <span className="font-semibold tabular-nums">{formatCurrency(entry.value)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Net Balances Card */}
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Roommate Net Balances</h2>
                  <p className="card-subtitle">Who is owed money and who owes money.</p>
                </div>
                <Link to="/settlements" className="btn btn-ghost btn-sm">
                  Settle
                  <ArrowRight size={14} />
                </Link>
              </div>

              {rawBalances.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No balance data available"
                  description="Once expenses are logged and split, each roommate's net balance will appear here."
                />
              ) : (
                <div className="flex-col gap-3">
                  {rawBalances.map((item, idx) => {
                    const name = resolveMemberName(item.user || item, members);
                    const amount = Number(item.netBalance ?? item.balance ?? item.amount ?? 0);
                    const isPositive = amount > 0.009;
                    const isNegative = amount < -0.009;

                    return (
                      <div
                        key={item.userId || item._id || idx}
                        className="flex items-center justify-between gap-3"
                        style={{
                          padding: '12px 14px',
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-md)',
                        }}
                      >
                        <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
                          <div className="avatar avatar-sm">{getInitials(name)}</div>
                          <div style={{ minWidth: 0 }}>
                            <div className="font-semibold truncate">{name}</div>
                            <div className="text-xs text-muted">
                              {isPositive ? 'Is owed money' : isNegative ? 'Owes money' : 'Settled up'}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`font-bold tabular-nums ${
                            isPositive ? 'text-success' : isNegative ? 'text-danger' : 'text-secondary'
                          }`}
                        >
                          {isPositive ? '+' : ''}
                          {formatCurrency(amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Recent Activities */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Recent Activity</h2>
                <p className="card-subtitle">Latest updates from your household.</p>
              </div>
            </div>

            {recentActivities.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No recent activity reported"
                description="Activity entries will appear here as roommates log expenses, complete tasks, and confirm settlements."
              />
            ) : (
              <div className="flex-col gap-3">
                {recentActivities.map((act, idx) => (
                  <div
                    key={act._id || act.id || idx}
                    className="flex items-center justify-between gap-3"
                    style={{
                      padding: '12px 14px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
                      <Badge variant="primary">{act.type || 'Update'}</Badge>
                      <span className="truncate">
                        {act.description || act.message || act.title || 'Household activity'}
                      </span>
                    </div>
                    <span className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
                      {formatDate(act.createdAt || act.date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
