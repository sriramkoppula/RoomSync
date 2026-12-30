import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Plus,
  RefreshCw,
  Check,
  X,
  ArrowRight,
  History,
  Info,
  Users,
} from 'lucide-react';
import { settlementService } from '../services/settlementService';
import { useHousehold } from '../hooks/useHousehold';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';
import NoHouseholdPrompt from '../components/NoHouseholdPrompt';
import Badge, { getStatusVariant } from '../components/Badge';
import { PAYMENT_METHODS } from '../utils/constants';
import {
  formatCurrency,
  formatDate,
  formatPaymentMethodLabel,
  getEntityId,
  getInitials,
  getUserDisplayName,
  normalizeStatus,
  resolveMemberName,
  toArray,
} from '../utils/formatters';

export default function SettlementsPage() {
  const { activeHouseholdId, members, loading: hhLoading } = useHousehold();
  const { user } = useAuth();
  const toast = useToast();
  const currentUserId = getEntityId(user);

  const [balances, setBalances] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    fromUser: currentUserId || '',
    toUser: '',
    amount: '',
    paymentMethod: 'upi',
    note: '',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [actionTarget, setActionTarget] = useState(null); // { item, status: 'completed' | 'rejected', label: 'Confirmed' | 'Rejected' }
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeHouseholdId) {
      setBalances([]);
      setSuggestions([]);
      setHistory([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [balData, sugData, histData] = await Promise.all([
        settlementService.getBalances(activeHouseholdId),
        settlementService.getSuggestions(activeHouseholdId).catch(() => []),
        settlementService.getHistory(activeHouseholdId).catch(() => []),
      ]);
      setBalances(toArray(balData, 'balances'));
      setSuggestions(toArray(sugData, 'suggestions'));
      setHistory(toArray(histData, 'settlements'));
    } catch (err) {
      setError(err.formattedMessage || 'Failed to load settlement data.');
      setBalances([]);
      setSuggestions([]);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [activeHouseholdId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openRecordModal = (prefill = null) => {
    setFormError('');
    if (prefill) {
      setForm({
        fromUser: currentUserId || getEntityId(prefill.from || prefill.fromUser || prefill.payer),
        toUser: getEntityId(prefill.to || prefill.toUser || prefill.receiver) || '',
        amount: Number(prefill.amount || 0).toFixed(2),
        paymentMethod: 'upi',
        note: '',
      });
    } else {
      const otherMember = members.find(
        (m) => getEntityId(m.user || m) !== currentUserId
      );
      setForm({
        fromUser: currentUserId || (members[0] ? getEntityId(members[0].user || members[0]) : ''),
        toUser: otherMember ? getEntityId(otherMember.user || otherMember) : '',
        amount: '',
        paymentMethod: 'upi',
        note: '',
      });
    }
    setModalOpen(true);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const amountNum = Number(form.amount);
    if (!form.toUser) {
      setFormError('Select the recipient roommate.');
      return;
    }
    if (String(form.toUser) === String(currentUserId)) {
      setFormError('You cannot record a settlement payment to yourself.');
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setFormError('Enter a payment amount greater than zero.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await settlementService.recordPayment({
        householdId: activeHouseholdId,
        toUser: form.toUser,
        amount: amountNum,
        paymentMethod: form.paymentMethod,
        note: form.note.trim(),
      });
      toast.success('Payment recorded and awaiting confirmation.');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.formattedMessage || 'Could not record payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!actionTarget) return;
    setUpdatingStatus(true);
    try {
      await settlementService.updateStatus(getEntityId(actionTarget.item), actionTarget.status);
      toast.success(`Payment ${actionTarget.label.toLowerCase()}.`);
      setActionTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err.formattedMessage || 'Could not update payment status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (hhLoading) return <LoadingState message="Loading household..." />;
  if (!activeHouseholdId) {
    return (
      <div className="flex-col gap-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Settlements & Payments</h1>
            <p className="page-subtitle">Track balances and record manual roommate payments.</p>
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
          <h1 className="page-title">Settlements & Payments</h1>
          <p className="page-subtitle">
            View roommate balances, simplified payment suggestions, and confirm manual payments.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={loadData} disabled={loading}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openRecordModal()}>
            <Plus size={16} />
            Record Payment
          </button>
        </div>
      </div>

      <div className="alert alert-info">
        <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
        <div className="alert-content">
          Settlements are <strong>manual payment confirmations</strong> only. Transfer money via
          Cash, UPI, or Bank Transfer externally, then record and confirm it here.
        </div>
      </div>

      {error && <ErrorBanner title="Failed to load settlements" message={error} onRetry={loadData} />}

      {loading && balances.length === 0 && history.length === 0 ? (
        <LoadingState message="Calculating roommate balances..." />
      ) : (
        <>
          <div className="dashboard-grid">
            {/* Net Balances */}
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Roommate Net Balances</h2>
                  <p className="card-subtitle">Positive means owed money; negative means owes money.</p>
                </div>
              </div>

              {balances.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No balances yet"
                  description="Net balances will appear here once household expenses are added."
                />
              ) : (
                <div className="flex-col gap-3">
                  {balances.map((item, idx) => {
                    const name = resolveMemberName(item.user || item, members);
                    const amount = Number(item.netBalance ?? item.balance ?? item.amount ?? 0);
                    const isPos = amount > 0.009;
                    const isNeg = amount < -0.009;
                    return (
                      <div
                        key={item.userId || item._id || idx}
                        className="flex items-center justify-between gap-3"
                        style={{
                          padding: '13px 15px',
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-md)',
                        }}
                      >
                        <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
                          <div className="avatar avatar-sm">{getInitials(name)}</div>
                          <div>
                            <div className="font-semibold">{name}</div>
                            <div className="text-xs text-muted">
                              {isPos ? 'Is owed money' : isNeg ? 'Owes money' : 'All settled up'}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`font-bold tabular-nums ${
                            isPos ? 'text-success' : isNeg ? 'text-danger' : 'text-secondary'
                          }`}
                        >
                          {isPos ? '+' : ''}
                          {formatCurrency(amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Simplified Suggestions */}
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Suggested Payments</h2>
                  <p className="card-subtitle">Minimum transfers needed to settle all balances.</p>
                </div>
              </div>

              {suggestions.length === 0 ? (
                <EmptyState
                  icon={ArrowLeftRight}
                  title="No pending suggestions"
                  description="Everyone appears settled up, or no expenses require reimbursement yet."
                />
              ) : (
                <div className="flex-col gap-3">
                  {suggestions.map((sug, idx) => {
                    const fromName = resolveMemberName(sug.from || sug.fromUser || sug.payer, members);
                    const toName = resolveMemberName(sug.to || sug.toUser || sug.receiver, members);
                    return (
                      <div
                        key={sug._id || sug.id || idx}
                        className="flex items-center justify-between gap-3"
                        style={{
                          padding: '13px 15px',
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-md)',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div className="flex items-center gap-2" style={{ minWidth: 0 }}>
                          <span className="font-semibold text-danger">{fromName}</span>
                          <ArrowRight size={14} className="text-muted" />
                          <span className="font-semibold text-success">{toName}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold tabular-nums">{formatCurrency(sug.amount)}</span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openRecordModal(sug)}
                          >
                            Record
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Payment History */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Payment History</h2>
                <p className="card-subtitle">Confirm or reject pending roommate payments.</p>
              </div>
              <History size={18} className="text-muted" />
            </div>

            {history.length === 0 ? (
              <EmptyState
                icon={History}
                title="No payments recorded yet"
                description="Use Record Payment when a roommate settles a share via Cash, UPI, or Bank Transfer."
              />
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>From</th>
                      <th>To</th>
                      <th>Method</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => {
                      const status = normalizeStatus(item.status);
                      const isPending = status === 'Pending';
                      return (
                        <tr key={getEntityId(item)}>
                          <td className="font-medium">
                            {resolveMemberName(item.from || item.fromUser || item.payer, members)}
                          </td>
                          <td className="font-medium">
                            {resolveMemberName(item.to || item.toUser || item.receiver, members)}
                          </td>
                          <td>
                            <Badge variant="neutral">
                              {formatPaymentMethodLabel(item.paymentMethod || item.method)}
                            </Badge>
                          </td>
                          <td className="text-secondary">{formatDate(item.createdAt || item.date)}</td>
                          <td>
                            <Badge variant={getStatusVariant(status)}>{status}</Badge>
                          </td>
                          <td style={{ textAlign: 'right' }} className="font-bold tabular-nums">
                            {formatCurrency(item.amount)}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {isPending ? (
                              <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  onClick={() =>
                                    setActionTarget({ item, status: 'completed', label: 'Confirmed' })
                                  }
                                >
                                  <Check size={14} />
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() =>
                                    setActionTarget({ item, status: 'rejected', label: 'Rejected' })
                                  }
                                >
                                  <X size={14} />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted">No actions</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Record Payment Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Manual Payment"
        subtitle="Log a payment made outside the app for confirmation."
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="settlement-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting && <span className="spinner spinner-sm" />}
              Submit Payment
            </button>
          </>
        }
      >
        <form id="settlement-form" className="form-stack" onSubmit={handleRecordPayment}>
          {formError && (
            <div className="alert alert-danger">
              <div className="alert-content">{formError}</div>
            </div>
          )}

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="pay-from" className="form-label">
                Paid By (You)
              </label>
              <input
                id="pay-from"
                type="text"
                className="form-input"
                value={getUserDisplayName(user)}
                disabled
              />
            </div>

            <div className="form-group">
              <label htmlFor="pay-to" className="form-label">
                Paid To <span className="required">*</span>
              </label>
              <select
                id="pay-to"
                className="form-select"
                value={form.toUser}
                onChange={(e) => setForm((p) => ({ ...p, toUser: e.target.value }))}
              >
                <option value="">Select roommate</option>
                {members
                  .filter((m) => String(getEntityId(m.user || m)) !== String(currentUserId))
                  .map((m) => {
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
              <label htmlFor="pay-amount" className="form-label">
                Amount <span className="required">*</span>
              </label>
              <input
                id="pay-amount"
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
              <label htmlFor="pay-method" className="form-label">
                Payment Method
              </label>
              <select
                id="pay-method"
                className="form-select"
                value={form.paymentMethod}
                onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="pay-note" className="form-label">
              Note / Reference (Optional)
            </label>
            <textarea
              id="pay-note"
              className="form-textarea"
              placeholder="e.g. UPI transaction reference or cash handover note"
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(actionTarget)}
        title={actionTarget?.status === 'completed' ? 'Confirm Payment' : 'Reject Payment'}
        message={`Are you sure you want to mark this payment of ${formatCurrency(
          actionTarget?.item?.amount
        )} as ${actionTarget?.label}?`}
        confirmLabel={actionTarget?.status === 'completed' ? 'Confirm Payment' : 'Reject Payment'}
        variant={actionTarget?.status === 'completed' ? 'primary' : 'danger'}
        loading={updatingStatus}
        onConfirm={handleUpdateStatus}
        onClose={() => setActionTarget(null)}
      />
    </div>
  );
}
