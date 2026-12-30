import React, { useCallback, useEffect, useState } from 'react';
import {
  Home,
  Plus,
  UserPlus,
  Copy,
  Check,
  Users,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { householdService } from '../services/householdService';
import { useHousehold } from '../hooks/useHousehold';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';
import Badge from '../components/Badge';
import {
  formatDate,
  getEntityId,
  getInitials,
  getUserDisplayName,
  getUserEmail,
} from '../utils/formatters';

export default function HouseholdsPage() {
  const {
    households,
    activeHouseholdId,
    selectHousehold,
    loading,
    error,
    refreshHouseholds,
    members,
    membersLoading,
    refreshMembers,
  } = useHousehold();
  const { user } = useAuth();
  const toast = useToast();

  const [selectedDetails, setSelectedDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  const [createForm, setCreateForm] = useState({ name: '', address: '', description: '' });
  const [inviteCode, setInviteCode] = useState('');
  const [formError, setFormError] = useState('');

  const [memberToRemove, setMemberToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const currentUserId = getEntityId(user);

  const fetchDetails = useCallback(async (id) => {
    if (!id) {
      setSelectedDetails(null);
      return;
    }
    setDetailsLoading(true);
    try {
      const data = await householdService.getById(id);
      setSelectedDetails(data?.household || data);
    } catch {
      setSelectedDetails(null);
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDetails(activeHouseholdId);
  }, [activeHouseholdId, fetchDetails]);

  const handleCopyCode = async (code, id) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      toast.success(`Invite code "${code}" copied to clipboard.`);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      toast.warning(`Copy this code manually: ${code}`);
    }
  };

  const handleCreateHousehold = async (e) => {
    e.preventDefault();
    if (!createForm.name.trim()) {
      setFormError('Household name is required.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const payload = {
        name: createForm.name.trim(),
        ...(createForm.address.trim() ? { address: createForm.address.trim() } : {}),
        ...(createForm.description.trim() ? { description: createForm.description.trim() } : {}),
      };
      const created = await householdService.create(payload);
      const newId = getEntityId(created?.household || created);
      toast.success(`Household "${payload.name}" created!`);
      setCreateForm({ name: '', address: '', description: '' });
      setCreateOpen(false);
      await refreshHouseholds();
      if (newId) selectHousehold(newId);
    } catch (err) {
      setFormError(err.formattedMessage || 'Could not create household.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinHousehold = async (e) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      setFormError('Please enter an invite code.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const joined = await householdService.join({ inviteCode: inviteCode.trim() });
      const newId = getEntityId(joined?.household || joined);
      toast.success('Successfully joined the household!');
      setInviteCode('');
      setJoinOpen(false);
      await refreshHouseholds();
      if (newId) selectHousehold(newId);
    } catch (err) {
      setFormError(err.formattedMessage || 'Could not join household. Check the invite code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove || !activeHouseholdId) return;
    const targetUserId = getEntityId(memberToRemove.user || memberToRemove);
    setRemoving(true);
    try {
      await householdService.removeMember(activeHouseholdId, targetUserId);
      toast.success('Member removed from household.');
      setMemberToRemove(null);
      await Promise.all([refreshMembers(), fetchDetails(activeHouseholdId)]);
    } catch (err) {
      toast.error(err.formattedMessage || 'Failed to remove member.');
    } finally {
      setRemoving(false);
    }
  };

  const activeDetails =
    selectedDetails || households.find((h) => getEntityId(h) === activeHouseholdId) || null;

  return (
    <div className="flex-col gap-5">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Households</h1>
          <p className="page-subtitle">
            Create a shared home, join with an invite code, and manage roommates.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={refreshHouseholds} disabled={loading}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setFormError('');
              setJoinOpen(true);
            }}
          >
            <UserPlus size={15} />
            Join Household
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setFormError('');
              setCreateOpen(true);
            }}
          >
            <Plus size={16} />
            Create Household
          </button>
        </div>
      </div>

      {error && <ErrorBanner title="Failed to load households" message={error} onRetry={refreshHouseholds} />}

      {loading && households.length === 0 ? (
        <LoadingState message="Loading households..." />
      ) : households.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Home}
            title="You're not in a household yet"
            description="Create a new household for your apartment or join your roommates using an invite code."
            action={
              <div className="flex gap-2" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setJoinOpen(true)}>
                  <UserPlus size={15} />
                  Join with Code
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                  <Plus size={16} />
                  Create Household
                </button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          {/* Household List */}
          <div className="grid-3">
            {households.map((h) => {
              const id = getEntityId(h);
              const isSelected = id === activeHouseholdId;
              const memberCount = Array.isArray(h.members) ? h.members.length : h.memberCount;
              return (
                <div
                  key={id}
                  className="card card-hover"
                  style={{
                    cursor: 'pointer',
                    borderColor: isSelected ? 'var(--accent-primary)' : undefined,
                    boxShadow: isSelected ? '0 0 0 1px rgba(99,102,241,0.45)' : undefined,
                  }}
                  onClick={() => selectHousehold(id)}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 11,
                        background: isSelected ? 'var(--accent-gradient)' : 'var(--accent-primary-soft)',
                        color: isSelected ? '#fff' : '#a5b4fc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Home size={19} />
                    </div>
                    {isSelected && <Badge variant="primary">Active</Badge>}
                  </div>

                  <h3 style={{ fontSize: 16.5, fontWeight: 700 }} className="truncate">
                    {h.name || 'Unnamed Household'}
                  </h3>
                  {h.address && (
                    <p className="text-sm text-secondary truncate" style={{ marginTop: 3 }}>
                      {h.address}
                    </p>
                  )}

                  <div className="divider" />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted flex items-center gap-2">
                      <Users size={13} />
                      {memberCount !== undefined ? `${memberCount} member${memberCount === 1 ? '' : 's'}` : 'View members'}
                    </span>

                    {h.inviteCode && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyCode(h.inviteCode, id);
                        }}
                        title="Copy invite code"
                      >
                        {copiedId === id ? <Check size={13} className="text-success" /> : <Copy size={13} />}
                        <span className="tabular-nums">{h.inviteCode}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Household Details & Members */}
          {activeDetails && (
            <div className="dashboard-grid">
              <div className="card">
                <div className="card-header">
                  <div>
                    <h2 className="card-title">{activeDetails.name}</h2>
                    <p className="card-subtitle">Household details and invite code</p>
                  </div>
                  {detailsLoading && <span className="spinner spinner-sm" />}
                </div>

                <div className="flex-col gap-4">
                  <div className="form-grid">
                    <div>
                      <div className="text-xs text-muted">Created</div>
                      <div className="font-medium mt-2">{formatDate(activeDetails.createdAt)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted">Total Members</div>
                      <div className="font-medium mt-2">{members.length || activeDetails.members?.length || 0}</div>
                    </div>
                  </div>

                  {activeDetails.address && (
                    <div>
                      <div className="text-xs text-muted">Address</div>
                      <div className="font-medium mt-2">{activeDetails.address}</div>
                    </div>
                  )}

                  {activeDetails.description && (
                    <div>
                      <div className="text-xs text-muted">Description</div>
                      <div className="text-secondary mt-2">{activeDetails.description}</div>
                    </div>
                  )}

                  {activeDetails.inviteCode && (
                    <div
                      style={{
                        padding: '14px 16px',
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div className="text-xs text-muted">Shareable Invite Code</div>
                        <div
                          className="font-bold tabular-nums"
                          style={{ fontSize: 19, letterSpacing: '0.08em', color: '#a5b4fc', marginTop: 2 }}
                        >
                          {activeDetails.inviteCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleCopyCode(activeDetails.inviteCode, 'detail')}
                      >
                        {copiedId === 'detail' ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                        {copiedId === 'detail' ? 'Copied' : 'Copy Code'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h2 className="card-title">Household Members</h2>
                    <p className="card-subtitle">Roommates currently in this household.</p>
                  </div>
                </div>

                {membersLoading ? (
                  <LoadingState message="Loading members..." />
                ) : members.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No members loaded"
                    description="Share your invite code with roommates so they can join this household."
                  />
                ) : (
                  <div className="flex-col gap-3">
                    {members.map((member, idx) => {
                      const person = member.user || member;
                      const memberId = getEntityId(person);
                      const name = getUserDisplayName(person);
                      const email = getUserEmail(person);
                      const role = member.role || person.role || 'Member';
                      const isSelf = currentUserId && memberId === currentUserId;

                      return (
                        <div
                          key={memberId || idx}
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
                              <div className="flex items-center gap-2">
                                <span className="font-semibold truncate">{name}</span>
                                {isSelf && <Badge variant="primary">You</Badge>}
                              </div>
                              {email && <div className="text-xs text-muted truncate">{email}</div>}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Badge variant={String(role).toLowerCase() === 'admin' ? 'info' : 'neutral'}>
                              {role}
                            </Badge>
                            {!isSelf && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                title="Remove member"
                                onClick={() => setMemberToRemove(member)}
                              >
                                <Trash2 size={15} className="text-danger" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Household Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a Household"
        subtitle="Set up a shared workspace for you and your roommates."
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="create-household-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting && <span className="spinner spinner-sm" />}
              Create Household
            </button>
          </>
        }
      >
        <form id="create-household-form" className="form-stack" onSubmit={handleCreateHousehold}>
          {formError && (
            <div className="alert alert-danger">
              <div className="alert-content">{formError}</div>
            </div>
          )}
          <div className="form-group">
            <label htmlFor="hh-name" className="form-label">
              Household Name <span className="required">*</span>
            </label>
            <input
              id="hh-name"
              type="text"
              className="form-input"
              placeholder="e.g. Maple Street Apt 4B"
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label htmlFor="hh-address" className="form-label">Address (Optional)</label>
            <input
              id="hh-address"
              type="text"
              className="form-input"
              placeholder="e.g. 42 MG Road, Bengaluru"
              value={createForm.address}
              onChange={(e) => setCreateForm((p) => ({ ...p, address: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label htmlFor="hh-desc" className="form-label">Description (Optional)</label>
            <textarea
              id="hh-desc"
              className="form-textarea"
              placeholder="Notes about house rules, rent day, etc."
              value={createForm.description}
              onChange={(e) => setCreateForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      {/* Join Household Modal */}
      <Modal
        isOpen={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Join a Household"
        subtitle="Enter the invite code shared by your roommate."
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setJoinOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="join-household-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting && <span className="spinner spinner-sm" />}
              Join Household
            </button>
          </>
        }
      >
        <form id="join-household-form" className="form-stack" onSubmit={handleJoinHousehold}>
          {formError && (
            <div className="alert alert-danger">
              <div className="alert-content">{formError}</div>
            </div>
          )}
          <div className="form-group">
            <label htmlFor="invite-code-input" className="form-label">
              Invite Code <span className="required">*</span>
            </label>
            <input
              id="invite-code-input"
              type="text"
              className="form-input"
              placeholder="e.g. ROOM-8A3F"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Remove Member Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        title="Remove Member"
        message={`Are you sure you want to remove ${getUserDisplayName(
          memberToRemove?.user || memberToRemove
        )} from this household?`}
        confirmLabel="Remove"
        loading={removing}
        onConfirm={handleRemoveMember}
        onClose={() => setMemberToRemove(null)}
      />
    </div>
  );
}
