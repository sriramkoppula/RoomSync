import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Receipt,
  Search,
  Edit2,
  Trash2,
  RefreshCw,
  PieChart as PieChartIcon,
  Wallet,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { expenseService } from '../services/expenseService';
import { useHousehold } from '../hooks/useHousehold';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';
import NoHouseholdPrompt from '../components/NoHouseholdPrompt';
import Badge from '../components/Badge';
import { CATEGORY_COLORS, CHART_COLORS, EXPENSE_CATEGORIES, SPLIT_TYPES } from '../utils/constants';
import {
  formatCategoryLabel,
  formatCurrency,
  formatDate,
  formatDateInput,
  getEntityId,
  getUserDisplayName,
  normalizeCategory,
  toArray,
} from '../utils/formatters';
import { validateExpenseSplits } from '../utils/validators';

function ExpenseChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: '#161b28',
        border: '1px solid rgba(148,163,184,0.22)',
        borderRadius: 10,
        padding: '9px 13px',
      }}
    >
      <div className="text-sm font-semibold">{label}</div>
      <div className="text-sm tabular-nums" style={{ color: '#a5b4fc' }}>
        {formatCurrency(payload[0].value)}
      </div>
    </div>
  );
}

const createInitialForm = (currentUserId, memberList) => ({
  title: '',
  amount: '',
  category: 'groceries',
  date: formatDateInput(new Date()),
  paidBy: currentUserId || (memberList[0] ? getEntityId(memberList[0].user || memberList[0]) : ''),
  description: '',
  splitType: 'equal',
  participants: memberList.map((m) => {
    const u = m.user || m;
    return {
      userId: getEntityId(u),
      name: getUserDisplayName(u),
      selected: true,
      amount: '',
      percentage: '',
    };
  }),
});

export default function ExpensesPage() {
  const { activeHouseholdId, members, loading: hhLoading } = useHousehold();
  const { user } = useAuth();
  const toast = useToast();
  const currentUserId = getEntityId(user);

  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [form, setForm] = useState(() => createInitialForm(currentUserId, members));
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadExpenses = useCallback(async () => {
    if (!activeHouseholdId) {
      setExpenses([]);
      setSummary(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [listData, summaryData] = await Promise.all([
        expenseService.getByHousehold(activeHouseholdId),
        expenseService.getSummary(activeHouseholdId).catch(() => null),
      ]);
      setExpenses(toArray(listData, 'expenses'));
      setSummary(summaryData);
    } catch (err) {
      setError(err.formattedMessage || 'Failed to load expenses.');
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, [activeHouseholdId]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const openAddModal = () => {
    setEditingExpense(null);
    setForm(createInitialForm(currentUserId, members));
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = async (expense) => {
    const id = getEntityId(expense);
    setFormError('');
    setEditingExpense(expense);

    let full = expense;
    try {
      const fetched = await expenseService.getSingle(id);
      if (fetched) full = fetched?.expense || fetched;
    } catch {
      // Fallback to list row data if single fetch fails
    }

    const existingSplits = Array.isArray(full.splits)
      ? full.splits
      : Array.isArray(full.participants)
        ? full.participants
        : [];
    const splitMap = new Map(
      existingSplits.map((s) => [getEntityId(s.user || s.userId || s), s])
    );

    const participantRows =
      members.length > 0
        ? members.map((m) => {
            const u = m.user || m;
            const uid = getEntityId(u);
            const match = splitMap.get(uid);
            return {
              userId: uid,
              name: getUserDisplayName(u),
              selected: splitMap.size > 0 ? Boolean(match) : true,
              amount: match?.amount ?? match?.share ?? '',
              percentage: match?.percentage ?? '',
            };
          })
        : existingSplits.map((s) => ({
            userId: getEntityId(s.user || s.userId || s),
            name: getUserDisplayName(s.user || s),
            selected: true,
            amount: s.amount ?? s.share ?? '',
            percentage: s.percentage ?? '',
          }));

    setForm({
      title: full.title || full.name || '',
      amount: full.amount ?? '',
      category: normalizeCategory(full.category),
      date: formatDateInput(full.expenseDate || full.date || full.createdAt),
      paidBy: getEntityId(full.paidBy) || currentUserId,
      description: full.description || full.notes || '',
      splitType: String(full.splitType || 'equal').toLowerCase(),
      participants: participantRows,
    });
    setModalOpen(true);
  };

  const updateParticipant = (userId, patch) => {
    setForm((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.userId === userId ? { ...p, ...patch } : p
      ),
    }));
  };

  const handleAutoDistribute = () => {
    const selected = form.participants.filter((p) => p.selected);
    if (selected.length === 0) return;

    if (form.splitType === 'percentage') {
      const even = Number((100 / selected.length).toFixed(2));
      let running = 0;
      setForm((prev) => ({
        ...prev,
        participants: prev.participants.map((p) => {
          if (!p.selected) return { ...p, percentage: '' };
          const idx = selected.findIndex((s) => s.userId === p.userId);
          const value =
            idx === selected.length - 1 ? Number((100 - running).toFixed(2)) : even;
          running += value;
          return { ...p, percentage: value };
        }),
      }));
    } else if (form.splitType === 'custom') {
      const total = Number(form.amount) || 0;
      const even = Number((total / selected.length).toFixed(2));
      let running = 0;
      setForm((prev) => ({
        ...prev,
        participants: prev.participants.map((p) => {
          if (!p.selected) return { ...p, amount: '' };
          const idx = selected.findIndex((s) => s.userId === p.userId);
          const value =
            idx === selected.length - 1 ? Number((total - running).toFixed(2)) : even;
          running += value;
          return { ...p, amount: value };
        }),
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Expense title is required.');
      return;
    }

    const selectedParticipants = form.participants.filter((p) => p.selected);
    const splitError = validateExpenseSplits({
      amount: form.amount,
      splitType: form.splitType,
      participants: selectedParticipants,
    });
    if (splitError) {
      setFormError(splitError);
      return;
    }

    const total = Number(form.amount);
    const participants = selectedParticipants.map((p) => {
      if (form.splitType === 'custom') {
        return { user: p.userId, share: Number(p.amount) };
      }
      if (form.splitType === 'percentage') {
        return {
          user: p.userId,
          percentage: Number(p.percentage),
        };
      }
      return {
        user: p.userId,
      };
    });

    const payload = {
      householdId: activeHouseholdId,
      title: form.title.trim(),
      amount: total,
      category: normalizeCategory(form.category),
      expenseDate: form.date || undefined,
      paidBy: form.paidBy || currentUserId,
      description: form.description.trim() || '',
      splitType: form.splitType,
      participants,
    };

    setSubmitting(true);
    setFormError('');
    try {
      if (editingExpense) {
        await expenseService.update(getEntityId(editingExpense), payload);
        toast.success('Expense updated successfully.');
      } else {
        await expenseService.create(payload);
        toast.success('Expense added successfully.');
      }
      setModalOpen(false);
      await loadExpenses();
    } catch (err) {
      setFormError(err.formattedMessage || 'Could not save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!expenseToDelete) return;
    setDeleting(true);
    try {
      await expenseService.remove(getEntityId(expenseToDelete));
      toast.success('Expense deleted.');
      setExpenseToDelete(null);
      await loadExpenses();
    } catch (err) {
      toast.error(err.formattedMessage || 'Failed to delete expense.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((exp) => {
      const normalizedCat = normalizeCategory(exp.category);
      const matchesCat = categoryFilter === 'All' || normalizedCat === categoryFilter;
      const matchesSearch =
        !q ||
        String(exp.title || exp.name || '').toLowerCase().includes(q) ||
        normalizedCat.includes(q) ||
        formatCategoryLabel(normalizedCat).toLowerCase().includes(q) ||
        getUserDisplayName(exp.paidBy).toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [expenses, search, categoryFilter]);

  const summaryObj = summary?.summary || summary;

  const totalAmount = useMemo(() => {
    if (summaryObj?.totalExpenses !== undefined) return Number(summaryObj.totalExpenses);
    if (summaryObj?.totalAmount !== undefined) return Number(summaryObj.totalAmount);
    if (summaryObj?.totalExpenseAmount !== undefined) return Number(summaryObj.totalExpenseAmount);
    return expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  }, [summaryObj, expenses]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    const add = (rawCat, val) => {
      const key = normalizeCategory(rawCat);
      map[key] = (map[key] || 0) + Number(val || 0);
    };

    if (Array.isArray(summaryObj?.byCategory)) {
      summaryObj.byCategory.forEach((c) => add(c.category || c._id || c.name, c.total ?? c.amount));
    } else if (summaryObj?.byCategory && typeof summaryObj.byCategory === 'object') {
      Object.entries(summaryObj.byCategory).forEach(([cat, val]) => add(cat, val));
    } else if (Array.isArray(summaryObj?.categoryBreakdown)) {
      summaryObj.categoryBreakdown.forEach((c) => add(c.category || c._id || c.name, c.total ?? c.amount));
    } else {
      expenses.forEach((e) => add(e.category, e.amount));
    }

    return Object.entries(map)
      .map(([key, value]) => ({ key, name: formatCategoryLabel(key), value }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [summaryObj, expenses]);

  const topCategory = categoryBreakdown[0];

  if (hhLoading) return <LoadingState message="Loading household..." />;
  if (!activeHouseholdId) {
    return (
      <div className="flex-col gap-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Expenses</h1>
            <p className="page-subtitle">Track and split shared bills with your roommates.</p>
          </div>
        </div>
        <NoHouseholdPrompt />
      </div>
    );
  }

  return (
    <div className="flex-col gap-5">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-subtitle">
            Log shared expenses with equal, custom, or percentage splitting.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={loadExpenses} disabled={loading}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} />
            Add Expense
          </button>
        </div>
      </div>

      {error && <ErrorBanner title="Failed to load expenses" message={error} onRetry={loadExpenses} />}

      {/* Summary Stats */}
      <div className="stats-grid-3">
        <StatCard
          label="Total Spent"
          value={formatCurrency(totalAmount)}
          meta="Across all logged expenses"
          icon={Wallet}
          tone="emerald"
        />
        <StatCard
          label="Expense Entries"
          value={expenses.length}
          meta={`${filteredExpenses.length} matching current filter`}
          icon={Receipt}
          tone="indigo"
        />
        <StatCard
          label="Top Category"
          value={topCategory ? topCategory.name : '—'}
          meta={topCategory ? formatCurrency(topCategory.value) : 'No expenses yet'}
          icon={TrendingUp}
          tone="amber"
        />
      </div>

      {/* Category Breakdown Chart */}
      {categoryBreakdown.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Category Breakdown</h2>
              <p className="card-subtitle">Spending totals across household categories.</p>
            </div>
            <PieChartIcon size={18} className="text-muted" />
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.16)' }}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ExpenseChartTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {categoryBreakdown.map((entry, idx) => (
                    <Cell
                      key={entry.key}
                      fill={CATEGORY_COLORS[entry.key] || CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Expense History Table */}
      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1, minWidth: 220 }}>
            <div className="input-with-icon" style={{ flex: 1, maxWidth: 340 }}>
              <span className="input-icon-left">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-input pad-left"
                placeholder="Search title, category, or payer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 160 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && expenses.length === 0 ? (
          <LoadingState message="Loading expenses..." />
        ) : filteredExpenses.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={expenses.length === 0 ? 'No expenses recorded yet' : 'No matching expenses'}
            description={
              expenses.length === 0
                ? 'Add your first shared expense to start tracking balances and category totals.'
                : 'Try adjusting your search query or category filter.'
            }
            action={
              expenses.length === 0 && (
                <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
                  <Plus size={15} />
                  Add Expense
                </button>
              )
            }
          />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Paid By</th>
                  <th>Split</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((exp) => (
                  <tr key={getEntityId(exp)}>
                    <td>
                      <div className="font-semibold">{exp.title || exp.name || 'Expense'}</div>
                      {exp.description && (
                        <div className="text-xs text-muted truncate" style={{ maxWidth: 260 }}>
                          {exp.description}
                        </div>
                      )}
                    </td>
                    <td>
                      <Badge variant="primary">{formatCategoryLabel(exp.category)}</Badge>
                    </td>
                    <td className="text-secondary">{getUserDisplayName(exp.paidBy)}</td>
                    <td>
                      <Badge variant="neutral">
                        {String(exp.splitType || 'equal').replace(/^\w/, (c) => c.toUpperCase())}
                      </Badge>
                    </td>
                    <td className="text-secondary">{formatDate(exp.expenseDate || exp.date || exp.createdAt)}</td>
                    <td style={{ textAlign: 'right' }} className="font-bold tabular-nums">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Edit expense"
                          onClick={() => openEditModal(exp)}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Delete expense"
                          onClick={() => setExpenseToDelete(exp)}
                        >
                          <Trash2 size={15} className="text-danger" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Expense Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExpense ? 'Edit Expense' : 'Add Expense'}
        subtitle="Fill in the details and choose how to split with roommates."
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="expense-form" className="btn btn-primary" disabled={submitting}>
              {submitting && <span className="spinner spinner-sm" />}
              {editingExpense ? 'Save Changes' : 'Add Expense'}
            </button>
          </>
        }
      >
        <form id="expense-form" className="form-stack" onSubmit={handleSubmit}>
          {formError && (
            <div className="alert alert-danger">
              <div className="alert-content">{formError}</div>
            </div>
          )}

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="exp-title" className="form-label">
                Title <span className="required">*</span>
              </label>
              <input
                id="exp-title"
                type="text"
                className="form-input"
                placeholder="e.g. Monthly Electricity Bill"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="exp-amount" className="form-label">
                Amount <span className="required">*</span>
              </label>
              <input
                id="exp-amount"
                type="number"
                step="0.01"
                min="0"
                className="form-input tabular-nums"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="exp-category" className="form-label">
                Category
              </label>
              <select
                id="exp-category"
                className="form-select"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="exp-date" className="form-label">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                className="form-input"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="exp-paidby" className="form-label">
              Paid By
            </label>
            <select
              id="exp-paidby"
              className="form-select"
              value={form.paidBy}
              onChange={(e) => setForm((p) => ({ ...p, paidBy: e.target.value }))}
            >
              {members.map((m) => {
                const u = m.user || m;
                const uid = getEntityId(u);
                return (
                  <option key={uid} value={uid}>
                    {getUserDisplayName(u)}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="exp-desc" className="form-label">
              Notes (Optional)
            </label>
            <textarea
              id="exp-desc"
              className="form-textarea"
              placeholder="Add bill reference, store name, or extra context..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              style={{ minHeight: 68 }}
            />
          </div>

          {/* Split Type Selector */}
          <div className="form-group">
            <div className="flex items-center justify-between gap-2">
              <label className="form-label">Split Method</label>
              {form.splitType !== 'equal' && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleAutoDistribute}
                >
                  Auto-distribute evenly
                </button>
              )}
            </div>
            <div className="tabs" style={{ width: '100%' }}>
              {SPLIT_TYPES.map((st) => (
                <button
                  key={st.value}
                  type="button"
                  className={`tab-btn ${form.splitType === st.value ? 'active' : ''}`}
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => setForm((p) => ({ ...p, splitType: st.value }))}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Participants Split Inputs */}
          <div className="flex-col gap-2">
            {form.participants.length === 0 ? (
              <div className="alert alert-info">
                <div className="alert-content">
                  No household members loaded yet. Add roommates to configure individual splits.
                </div>
              </div>
            ) : (
              form.participants.map((p) => {
                const selectedCount = form.participants.filter((x) => x.selected).length || 1;
                const equalShare = p.selected && Number(form.amount) > 0
                  ? Number(form.amount) / selectedCount
                  : 0;

                return (
                  <div
                    key={p.userId}
                    className="flex items-center justify-between gap-3"
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <label className="flex items-center gap-3" style={{ cursor: 'pointer', flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={p.selected}
                        onChange={(e) => updateParticipant(p.userId, { selected: e.target.checked })}
                        style={{ accentColor: '#6366f1', width: 16, height: 16 }}
                      />
                      <span className="font-medium">{p.name}</span>
                    </label>

                    {form.splitType === 'equal' && (
                      <span className="text-sm font-semibold tabular-nums text-secondary">
                        {formatCurrency(equalShare)}
                      </span>
                    )}

                    {form.splitType === 'custom' && (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-input tabular-nums"
                        style={{ width: 120, padding: '6px 10px' }}
                        placeholder="0.00"
                        disabled={!p.selected}
                        value={p.amount}
                        onChange={(e) => updateParticipant(p.userId, { amount: e.target.value })}
                      />
                    )}

                    {form.splitType === 'percentage' && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          className="form-input tabular-nums"
                          style={{ width: 96, padding: '6px 10px' }}
                          placeholder="0"
                          disabled={!p.selected}
                          value={p.percentage}
                          onChange={(e) =>
                            updateParticipant(p.userId, { percentage: e.target.value })
                          }
                        />
                        <span className="text-muted text-sm">%</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(expenseToDelete)}
        title="Delete Expense"
        message={`Are you sure you want to delete "${
          expenseToDelete?.title || expenseToDelete?.name || 'this expense'
        }"? This may recalculate roommate balances.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setExpenseToDelete(null)}
      />
    </div>
  );
}
