import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  CheckSquare,
  Calendar as CalendarIcon,
  List,
  Edit2,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { useHousehold } from '../hooks/useHousehold';
import { useToast } from '../hooks/useToast';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';
import NoHouseholdPrompt from '../components/NoHouseholdPrompt';
import Badge, { getPriorityVariant, getStatusVariant } from '../components/Badge';
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants';
import {
  formatDate,
  formatDateInput,
  getEntityId,
  getInitials,
  getUserDisplayName,
  normalizePriority,
  normalizeStatus,
  resolveMemberName,
  toArray,
  toBackendPriority,
  toBackendTaskStatus,
} from '../utils/formatters';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const emptyTaskForm = {
  title: '',
  description: '',
  assignedTo: '',
  dueDate: '',
  priority: 'medium',
  status: 'pending',
};

export default function TasksPage() {
  const { activeHouseholdId, members, loading: hhLoading } = useHousehold();
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('list');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(emptyTaskForm);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = useCallback(async () => {
    if (!activeHouseholdId) {
      setTasks([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await taskService.getByHousehold(activeHouseholdId);
      setTasks(toArray(data, 'tasks'));
    } catch (err) {
      setError(err.formattedMessage || 'Failed to load household tasks.');
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [activeHouseholdId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setForm({
      ...emptyTaskForm,
      assignedTo: members[0] ? getEntityId(members[0].user || members[0]) : '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title || '',
      description: task.description || '',
      assignedTo: getEntityId(task.assignedTo) || '',
      dueDate: formatDateInput(task.dueDate),
      priority: toBackendPriority(task.priority),
      status: toBackendTaskStatus(task.status),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Task title is required.');
      return;
    }
    if (!form.assignedTo) {
      setFormError('Please assign this task to a roommate.');
      return;
    }
    if (!form.dueDate) {
      setFormError('Due date is required.');
      return;
    }

    const payload = {
      householdId: activeHouseholdId,
      title: form.title.trim(),
      description: form.description.trim() || '',
      assignedTo: form.assignedTo,
      dueDate: form.dueDate,
      priority: toBackendPriority(form.priority),
      status: toBackendTaskStatus(form.status),
    };

    setSubmitting(true);
    setFormError('');
    try {
      if (editingTask) {
        await taskService.update(getEntityId(editingTask), payload);
        toast.success('Task updated successfully.');
      } else {
        await taskService.create(payload);
        toast.success('Task created and assigned.');
      }
      setModalOpen(false);
      await loadTasks();
    } catch (err) {
      setFormError(err.formattedMessage || 'Could not save task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (task, nextStatus) => {
    const id = getEntityId(task);
    const backendStatus = toBackendTaskStatus(nextStatus);
    const displayStatus = normalizeStatus(backendStatus);
    try {
      await taskService.updateStatus(id, backendStatus);
      setTasks((prev) =>
        prev.map((t) => (getEntityId(t) === id ? { ...t, status: backendStatus } : t))
      );
      toast.success(`Task marked as "${displayStatus}".`);
    } catch (err) {
      toast.error(err.formattedMessage || 'Could not update task status.');
    }
  };

  const handleDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await taskService.remove(getEntityId(taskToDelete));
      toast.success('Task deleted.');
      setTaskToDelete(null);
      await loadTasks();
    } catch (err) {
      toast.error(err.formattedMessage || 'Could not delete task.');
    } finally {
      setDeleting(false);
    }
  };

  const counts = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    tasks.forEach((t) => {
      const s = normalizeStatus(t.status);
      if (s === 'Completed') completed += 1;
      else if (s === 'In Progress') inProgress += 1;
      else pending += 1;
    });
    return { pending, inProgress, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const s = toBackendTaskStatus(t.status);
      const p = toBackendPriority(t.priority);
      return (
        (statusFilter === 'All' || s === statusFilter) &&
        (priorityFilter === 'All' || p === priorityFilter)
      );
    });
  }, [tasks, statusFilter, priorityFilter]);

  // Build calendar cells for current month
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayIndex; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayTasks = tasks.filter((t) => formatDateInput(t.dueDate) === dateStr);
      cells.push({ day, dateStr, tasks: dayTasks });
    }
    return cells;
  }, [calendarMonth, tasks]);

  if (hhLoading) return <LoadingState message="Loading household..." />;
  if (!activeHouseholdId) {
    return (
      <div className="flex-col gap-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Tasks</h1>
            <p className="page-subtitle">Coordinate household chores and due dates.</p>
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
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">
            Assign chores to roommates, set priorities, and track completion.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={loadTasks} disabled={loading}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            Create Task
          </button>
        </div>
      </div>

      {error && <ErrorBanner title="Failed to load tasks" message={error} onRetry={loadTasks} />}

      <div className="stats-grid-3">
        <StatCard
          label="Pending"
          value={counts.pending}
          meta="Waiting to be started"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="In Progress"
          value={counts.inProgress}
          meta="Currently underway"
          icon={AlertCircle}
          tone="sky"
        />
        <StatCard
          label="Completed"
          value={counts.completed}
          meta="Finished chores"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group">
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              {TASK_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="All">All Priorities</option>
              {TASK_PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List size={14} />
              List
            </button>
            <button
              type="button"
              className={`tab-btn ${viewMode === 'calendar' ? 'active' : ''}`}
              onClick={() => setViewMode('calendar')}
            >
              <CalendarIcon size={14} />
              Calendar
            </button>
          </div>
        </div>

        {loading && tasks.length === 0 ? (
          <LoadingState message="Loading tasks..." />
        ) : viewMode === 'list' ? (
          filteredTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={tasks.length === 0 ? 'No tasks yet' : 'No matching tasks'}
              description={
                tasks.length === 0
                  ? 'Create your first household task to assign cleaning, groceries, or bill reminders.'
                  : 'Try clearing the status or priority filters.'
              }
              action={
                tasks.length === 0 && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                    <Plus size={15} />
                    Create Task
                  </button>
                )
              }
            />
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Assigned To</th>
                    <th>Due Date</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map((task) => {
                    const statusValue = toBackendTaskStatus(task.status);
                    const priority = normalizePriority(task.priority);
                    const assigneeName = task.assignedTo
                      ? resolveMemberName(task.assignedTo, members)
                      : 'Unassigned';

                    return (
                      <tr key={getEntityId(task)}>
                        <td>
                          <div className="font-semibold">{task.title}</div>
                          {task.description && (
                            <div className="text-xs text-muted truncate" style={{ maxWidth: 260 }}>
                              {task.description}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            {task.assignedTo && (
                              <div className="avatar avatar-sm">{getInitials(assigneeName)}</div>
                            )}
                            <span className="text-secondary">{assigneeName}</span>
                          </div>
                        </td>
                        <td className="text-secondary">{formatDate(task.dueDate)}</td>
                        <td>
                          <Badge variant={getPriorityVariant(priority)}>{priority}</Badge>
                        </td>
                        <td>
                          <select
                            className="form-select"
                            value={statusValue}
                            onChange={(e) => handleStatusChange(task, e.target.value)}
                            style={{ width: 138, padding: '5px 8px', fontSize: 12.5 }}
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Edit task"
                              onClick={() => openEditModal(task)}
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Delete task"
                              onClick={() => setTaskToDelete(task)}
                            >
                              <Trash2 size={15} className="text-danger" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          /* Calendar View */
          <div className="flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>
                {calendarMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-icon"
                  onClick={() =>
                    setCalendarMonth(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                    )
                  }
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-icon"
                  onClick={() =>
                    setCalendarMonth(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                    )
                  }
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(96px, 1fr))',
                  gap: 6,
                }}
              >
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="text-xs text-muted font-semibold"
                    style={{ textAlign: 'center', padding: '6px 0', textTransform: 'uppercase' }}
                  >
                    {day}
                  </div>
                ))}
                {calendarDays.map((cell, idx) =>
                  cell === null ? (
                    <div key={`empty-${idx}`} style={{ minHeight: 86 }} />
                  ) : (
                    <div
                      key={cell.dateStr}
                      style={{
                        minHeight: 86,
                        padding: 8,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <span className="text-xs font-semibold text-secondary">{cell.day}</span>
                      {cell.tasks.slice(0, 3).map((t) => (
                        <button
                          key={getEntityId(t)}
                          type="button"
                          onClick={() => openEditModal(t)}
                          style={{
                            textAlign: 'left',
                            border: 'none',
                            borderRadius: 5,
                            padding: '3px 6px',
                            fontSize: 11,
                            cursor: 'pointer',
                            background: 'var(--accent-primary-soft)',
                            color: '#c7d2fe',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={`${t.title} (${normalizeStatus(t.status)})`}
                        >
                          {t.title}
                        </button>
                      ))}
                      {cell.tasks.length > 3 && (
                        <span className="text-xs text-muted">+{cell.tasks.length - 3} more</span>
                      )}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Edit Task' : 'Create Task'}
        subtitle="Assign a roommate, due date, and priority level."
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="task-form" className="btn btn-primary" disabled={submitting}>
              {submitting && <span className="spinner spinner-sm" />}
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </>
        }
      >
        <form id="task-form" className="form-stack" onSubmit={handleSubmit}>
          {formError && (
            <div className="alert alert-danger">
              <div className="alert-content">{formError}</div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="task-title" className="form-label">
              Task Title <span className="required">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              className="form-input"
              placeholder="e.g. Take out recycling"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label htmlFor="task-desc" className="form-label">
              Description (Optional)
            </label>
            <textarea
              id="task-desc"
              className="form-textarea"
              placeholder="Add any helpful instructions..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="task-assignee" className="form-label">
                Assign To
              </label>
              <select
                id="task-assignee"
                className="form-select"
                value={form.assignedTo}
                onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))}
              >
                <option value="">Unassigned</option>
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
              <label htmlFor="task-due" className="form-label">
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                className="form-input"
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="task-priority" className="form-label">
                Priority
              </label>
              <select
                id="task-priority"
                className="form-select"
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="task-status" className="form-label">
                Status
              </label>
              <select
                id="task-status"
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(taskToDelete)}
        title="Delete Task"
        message={`Are you sure you want to delete "${taskToDelete?.title || 'this task'}"?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setTaskToDelete(null)}
      />
    </div>
  );
}
