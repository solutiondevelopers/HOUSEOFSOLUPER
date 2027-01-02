import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArchiveRestore,
  Crown,
  History,
  KeyRound,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  createAdminUser,
  fetchAdminEscalations,
  fetchAdminUsers,
  updateAdminEscalation,
  updateAdminUser,
} from '../../api/auth';
import {
  fetchSuperAdminAuditLogs,
  fetchSuperAdminDeleted,
  fetchSuperAdminOverview,
  fetchSuperAdminRevisions,
  purgeDeletedItem,
  removeAdminUser,
  restoreDeletedItem,
  revertSuperAdminRevision,
} from '../../api/cms';
import { useAuth } from '../../context/authState';
import { useSiteContent } from '../../context/siteContentState';
import AdminPostsModerationPanel from './AdminPostsModerationPanel';
import AdminProfilesPanel from './AdminProfilesPanel';
import MemberPostsPanel from './MemberPostsPanel';
import MemberProfileEditor from './MemberProfileEditor';
import { getPortalThemeClasses } from './portalStyles';
import SiteContentEditor from './SiteContentEditor';

const ALL_ROLES = ['SUPERADMIN', 'ADMIN', 'MEMBER'];
const ESCALATION_STATUSES = [
  'Queued for Mentor Review',
  'In Review',
  'Resolved',
  'Dismissed',
];

const SUPERADMIN_TABS = [
  { key: 'roles', label: 'Roles & Users' },
  { key: 'revisions', label: 'Admin Edits & Revert' },
  { key: 'deleted', label: 'Deleted Data Vault' },
  { key: 'audits', label: 'Audit Trail' },
  { key: 'content', label: 'Portfolio & Blogs CMS' },
  { key: 'profile', label: 'Edit Profile' },
];

export default function SuperAdminDashboard({ theme = 'dark' }) {
  const { user, logout, refreshSession, adminIdleTimeoutMs } = useAuth();
  const cms = useSiteContent();
  const navigate = useNavigate();
  const location = useLocation();
  const { cardClass, subCardClass, inputClass, mutedText, primaryBtnClass } =
    getPortalThemeClasses(theme);
  const idleMinutes = Math.max(1, Math.round((adminIdleTimeoutMs || 20 * 60 * 1000) / 60_000));

  const validTabKeys = new Set(SUPERADMIN_TABS.map((t) => t.key));
  const requestedTab = new URLSearchParams(location.search).get('tab');
  const [activeTab, setActiveTab] = useState(
    requestedTab && validTabKeys.has(requestedTab) ? requestedTab : 'roles',
  );

  useEffect(() => {
    const nextTab = new URLSearchParams(location.search).get('tab');
    if (nextTab && SUPERADMIN_TABS.some((t) => t.key === nextTab)) {
      setActiveTab(nextTab);
    }
  }, [location.search]);
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [revisions, setRevisions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [deletedVault, setDeletedVault] = useState({
    deletedPosts: [],
    deletedSections: [],
    deletedMedia: [],
    removedUsers: [],
  });
  const [escalations, setEscalations] = useState([]);
  const [notesByTicket, setNotesByTicket] = useState({});
  const [roleFilter, setRoleFilter] = useState('');
  const [revFilter, setRevFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'MEMBER',
  });
  const [resetTargetId, setResetTargetId] = useState(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');

  const handleAuthError = useCallback(
    async (err, fallback) => {
      if (err?.status === 401) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setError(err?.message || fallback);
    },
    [refreshSession],
  );

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [ov, usersRes, revRes, auditRes, delRes, escRes] = await Promise.all([
        fetchSuperAdminOverview(),
        fetchAdminUsers(),
        fetchSuperAdminRevisions(revFilter === 'admin' ? { editorRole: 'ADMIN' } : {}),
        fetchSuperAdminAuditLogs(roleFilter ? { actorRole: roleFilter } : {}),
        fetchSuperAdminDeleted(),
        fetchAdminEscalations(),
      ]);
      setOverview(ov?.summary || null);
      setUsers(usersRes?.users || []);
      setRevisions(revRes?.revisions || []);
      setAuditLogs(auditRes?.logs || []);
      setDeletedVault({
        deletedPosts: delRes?.deletedPosts || [],
        deletedSections: delRes?.deletedSections || [],
        deletedMedia: delRes?.deletedMedia || [],
        removedUsers: delRes?.removedUsers || [],
      });
      const tickets = escRes?.escalations || [];
      setEscalations(tickets);
      setNotesByTicket(
        Object.fromEntries(tickets.map((t) => [t.ticketId, t.moderatorNote || ''])),
      );
    } catch (err) {
      await handleAuthError(err, 'Failed to load superadmin console.');
    } finally {
      setLoading(false);
    }
  }, [handleAuthError, revFilter, roleFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setActionMsg('');
    setCreating(true);
    try {
      const res = await createAdminUser(newUser);
      setNewUser({ username: '', displayName: '', password: '', role: 'MEMBER' });
      setActionMsg(`Allotted ${res.user.role} position to "@${res.user.username}".`);
      await loadAll();
    } catch (err) {
      await handleAuthError(err, 'Unable to allot account.');
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (account, nextRole) => {
    setError('');
    setActionMsg('');
    try {
      await updateAdminUser(account.id, { role: nextRole });
      setActionMsg(`Updated "@${account.username}" role to ${nextRole}.`);
      await loadAll();
    } catch (err) {
      await handleAuthError(err, 'Unable to update account role.');
    }
  };

  const handleRemoveUser = async (account) => {
    setError('');
    setActionMsg('');
    try {
      await removeAdminUser(account.id);
      setActionMsg(`Removed access for "@${account.username}".`);
      await loadAll();
    } catch (err) {
      await handleAuthError(err, 'Unable to remove user.');
    }
  };

  const handlePasswordReset = async (e, account) => {
    e.preventDefault();
    setError('');
    setActionMsg('');
    if (account.role === 'SUPERADMIN' && account.id !== user?.id) {
      setError('One SUPERADMIN cannot change or reset the password of another SUPERADMIN.');
      return;
    }
    try {
      await updateAdminUser(account.id, { password: resetPasswordValue });
      setResetTargetId(null);
      setResetPasswordValue('');
      setActionMsg(`Reset password for "@${account.username}".`);
      await loadAll();
    } catch (err) {
      await handleAuthError(err, 'Unable to reset password.');
    }
  };

  const handleRevertRevision = async (rev) => {
    setError('');
    setActionMsg('');
    try {
      await revertSuperAdminRevision(rev.id);
      if (cms?.refreshSiteContent) await cms.refreshSiteContent();
      setActionMsg(`Reverted change "${rev.summary}" on section "${rev.sectionKey}".`);
      await loadAll();
    } catch (err) {
      await handleAuthError(err, 'Unable to revert revision.');
    }
  };

  const handleRestore = async (entityType, id, label) => {
    setError('');
    setActionMsg('');
    try {
      await restoreDeletedItem(entityType, id);
      if (cms?.refreshSiteContent) await cms.refreshSiteContent();
      if (cms?.refreshPublicPosts) await cms.refreshPublicPosts();
      setActionMsg(`Retrieved & restored ${entityType}: ${label}.`);
      await loadAll();
    } catch (err) {
      await handleAuthError(err, 'Unable to restore item.');
    }
  };

  const handlePurge = async (entityType, id, label) => {
    setError('');
    setActionMsg('');
    try {
      await purgeDeletedItem(entityType, id);
      if (cms?.refreshPublicPosts) await cms.refreshPublicPosts();
      setActionMsg(`Permanently deleted ${entityType}: ${label}.`);
      await loadAll();
    } catch (err) {
      await handleAuthError(err, 'Unable to purge item.');
    }
  };

  const handleEscalationChange = async (ticket, nextStatus) => {
    setError('');
    setActionMsg('');
    try {
      await updateAdminEscalation(ticket.ticketId, {
        status: nextStatus,
        moderatorNote: notesByTicket[ticket.ticketId] ?? ticket.moderatorNote ?? '',
      });
      setActionMsg(`Updated ticket ${ticket.ticketId} to "${nextStatus}".`);
      await loadAll();
    } catch (err) {
      await handleAuthError(err, 'Unable to update escalation ticket.');
    }
  };

  return (
    <section className="min-h-screen pt-28 pb-24 px-6 relative z-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className={`p-6 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${cardClass}`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Crown className="w-4 h-4 text-amber-500" />
              <span className={`text-xs uppercase tracking-widest font-bold ${mutedText}`}>
                Superadmin Control Plane
              </span>
            </div>
            <h1 className="text-2xl font-bold">Full Governance &amp; Audit Console</h1>
            <p className={`text-xs mt-1 ${mutedText}`}>
              Signed in as {user?.displayName} (@{user?.username}) · SUPERADMIN · Auto-logout after {idleMinutes} min inactivity
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all disabled:opacity-50 ${primaryBtnClass}`}
          >
            <LogOut className="w-4 h-4" />
            {signingOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </div>

        {error && (
          <div role="alert" className="p-4 border border-red-500/30 bg-red-500/10 text-red-400 rounded-xl text-xs">
            {error}
          </div>
        )}
        {actionMsg && (
          <div className="p-4 border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 rounded-xl text-xs">
            {actionMsg}
          </div>
        )}

        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              ['Superadmins', overview.activeSuperAdmins],
              ['Admins', overview.activeAdmins],
              ['Members', overview.activeMembers],
              ['Admin Edits', overview.unrevertedAdminRevisions],
              ['Deleted Items', overview.deletedItemsTotal],
              ['Audit Events', overview.auditCount],
            ].map(([label, val]) => (
              <div key={label} className={`p-4 border ${cardClass}`}>
                <div className={`text-[11px] uppercase tracking-wider ${mutedText}`}>{label}</div>
                <div className="text-2xl font-bold mt-1">{val ?? 0}</div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {SUPERADMIN_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border rounded-xl transition-all ${
                activeTab === tab.key
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : `${cardClass} hover:border-amber-500/60`
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className={`p-8 border text-center text-sm ${cardClass}`}>
            Loading Superadmin governance console...
          </div>
        ) : (
          <>
            {activeTab === 'roles' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={handleCreateUser} className={`p-6 border space-y-4 ${cardClass}`}>
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-amber-500" />
                    <h2 className="text-sm font-bold uppercase tracking-wider">
                      Allot Role &amp; Account
                    </h2>
                  </div>

                  <div>
                    <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={64}
                      value={newUser.username}
                      onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                      className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                      placeholder="username"
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={newUser.displayName}
                      onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })}
                      className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                      placeholder="Full Name"
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      Initial Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={12}
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                      className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                      placeholder="12+ chars, mixed classes"
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      Allot Position
                    </label>
                    <select
                      aria-label="Allot account role"
                      value={newUser.role}
                      onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                      className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={creating}
                    className={`w-full py-2.5 text-xs font-bold uppercase tracking-wider disabled:opacity-50 ${primaryBtnClass}`}
                  >
                    {creating ? 'Allotting...' : 'Allot Account'}
                  </button>
                </form>

                <div className={`lg:col-span-2 p-6 border space-y-4 ${cardClass}`}>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-500" />
                    <h2 className="text-sm font-bold uppercase tracking-wider">
                      All Roles Directory ({users.length})
                    </h2>
                  </div>

                  <div className="space-y-2.5 max-h-[28rem] overflow-y-auto pr-1">
                    {users.map((account) => {
                      const isPeerSuperAdmin =
                        account.role === 'SUPERADMIN' && account.id !== user?.id;
                      return (
                      <div key={account.id} className={`p-3 border space-y-2 ${subCardClass}`}>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold">
                              {account.displayName}{' '}
                              <span className={`text-xs ${mutedText}`}>@{account.username}</span>
                            </div>
                            <div className={`text-[11px] ${mutedText}`}>
                              Role: {account.role} · {account.isActive ? 'Active' : 'Removed / Disabled'}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              aria-label={`Role for ${account.username}`}
                              value={account.role}
                              onChange={(e) => handleRoleChange(account, e.target.value)}
                              className={`px-2 py-1 text-[11px] border focus:outline-none ${inputClass}`}
                            >
                              {ALL_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                account.isActive
                                  ? handleRemoveUser(account)
                                  : handleRestore('USER', account.id, `@${account.username}`)
                              }
                              className="px-2.5 py-1 text-[11px] font-bold uppercase border border-slate-500/40 rounded-lg hover:bg-slate-500/10"
                            >
                              {account.isActive ? 'Remove' : 'Restore'}
                            </button>
                            <button
                              type="button"
                              disabled={isPeerSuperAdmin}
                              title={
                                isPeerSuperAdmin
                                  ? 'One SUPERADMIN cannot change another SUPERADMIN password'
                                  : 'Reset password'
                              }
                              onClick={() => {
                                if (isPeerSuperAdmin) return;
                                setResetTargetId((prev) => (prev === account.id ? null : account.id));
                                setResetPasswordValue('');
                              }}
                              className="px-2.5 py-1 text-[11px] font-bold uppercase border border-slate-500/40 rounded-lg inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <KeyRound className="w-3 h-3" /> Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePurge('USER', account.id, `@${account.username}`)}
                              className="px-2 py-1 text-[11px] font-bold uppercase border border-red-500/40 text-red-400 rounded-lg hover:bg-red-500/10"
                              title="Permanently delete user"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {resetTargetId === account.id && !isPeerSuperAdmin && (
                          <form
                            onSubmit={(e) => handlePasswordReset(e, account)}
                            className="flex gap-2 pt-2 border-t border-slate-500/20"
                          >
                            <input
                              type="password"
                              required
                              minLength={12}
                              value={resetPasswordValue}
                              onChange={(e) => setResetPasswordValue(e.target.value)}
                              placeholder="New 12+ char password"
                              className={`flex-1 px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                            />
                            <button
                              type="submit"
                              className="px-3 py-1.5 text-xs font-bold uppercase bg-amber-600 text-white rounded-lg"
                            >
                              Save Password
                            </button>
                          </form>
                        )}
                      </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'revisions' && (
              <div className={`p-6 border space-y-4 ${cardClass}`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-amber-500" />
                    <h2 className="text-sm font-bold uppercase tracking-wider">
                      Portfolio Change History &amp; Revert Admin Changes
                    </h2>
                  </div>

                  <select
                    aria-label="Filter revisions"
                    value={revFilter}
                    onChange={(e) => setRevFilter(e.target.value)}
                    className={`px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                  >
                    <option value="all">All Editors</option>
                    <option value="admin">Admin Changes Only</option>
                  </select>
                </div>

                {revisions.length === 0 ? (
                  <p className={`text-xs ${mutedText}`}>No content revisions recorded yet.</p>
                ) : (
                  <div className="space-y-3 max-h-[34rem] overflow-y-auto pr-1">
                    {revisions.map((rev) => (
                      <div key={rev.id} className={`p-4 border space-y-2 ${subCardClass}`}>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold uppercase">
                                [{rev.sectionKey}]
                              </span>
                              <span className="text-xs font-semibold">{rev.summary}</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 border border-amber-500/40 text-amber-500 rounded-full">
                                {rev.editorRole}
                              </span>
                              {rev.revertedAt && (
                                <span className="text-[10px] font-bold px-2 py-0.5 border border-emerald-500/40 text-emerald-400 rounded-full">
                                  REVERTED
                                </span>
                              )}
                            </div>
                            <div className={`text-[11px] mt-1 ${mutedText}`}>
                              By @{rev.editor?.username || 'system'} ·{' '}
                              {new Date(rev.createdAt).toLocaleString()}
                            </div>
                          </div>

                          {!rev.revertedAt && (
                            <button
                              type="button"
                              onClick={() => handleRevertRevision(rev)}
                              className="px-3 py-1.5 text-xs font-bold uppercase border border-amber-500/50 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center gap-1.5 self-start"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Revert Change
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'deleted' && (
              <div className={`p-6 border space-y-5 ${cardClass}`}>
                <div className="flex items-center gap-2">
                  <ArchiveRestore className="w-4 h-4 text-amber-500" />
                  <h2 className="text-sm font-bold uppercase tracking-wider">
                    Deleted Data Vault (Retrieve or Purge Forever)
                  </h2>
                </div>

                {[
                  ['Deleted Member & Author Blogs', 'BLOG_POST', deletedVault.deletedPosts, (item) => `${item.title} (by @${item.author?.username || 'member'}, deleted by @${item.deletedBy?.username || 'user'})`],
                  ['Deleted Portfolio Sections', 'SITE_SECTION', deletedVault.deletedSections, (item) => `${item.title} (${item.sectionKey})`],
                  ['Deleted Uploaded Media', 'SITE_MEDIA', deletedVault.deletedMedia, (item) => `${item.filename} (${item.mimeType})`],
                  ['Removed / Deactivated Users', 'USER', deletedVault.removedUsers, (item) => `${item.displayName} (@${item.username} · ${item.role})`],
                ].map(([heading, entityType, list, formatLabel]) => (
                  <div key={entityType} className="space-y-2">
                    <h3 className={`text-xs font-bold uppercase tracking-wider ${mutedText}`}>
                      {heading} ({list.length})
                    </h3>
                    {list.length === 0 ? (
                      <p className={`text-xs ${mutedText}`}>None.</p>
                    ) : (
                      <div className="space-y-2">
                        {list.map((item) => {
                          const itemId = item.id || item.sectionKey;
                          const label = formatLabel(item);
                          return (
                            <div
                              key={itemId}
                              className={`p-3 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${subCardClass}`}
                            >
                              <div>
                                <div className="text-xs font-semibold">{label}</div>
                                <div className={`text-[11px] ${mutedText}`}>
                                  Timestamp: {new Date(item.deletedAt || item.updatedAt).toLocaleString()}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleRestore(entityType, itemId, label)}
                                  className="px-2.5 py-1 text-[11px] font-bold uppercase border border-emerald-500/40 text-emerald-400 rounded-lg hover:bg-emerald-500/10 inline-flex items-center gap-1"
                                >
                                  <ArchiveRestore className="w-3 h-3" /> Retrieve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePurge(entityType, itemId, label)}
                                  className="px-2.5 py-1 text-[11px] font-bold uppercase border border-red-500/40 text-red-400 rounded-lg hover:bg-red-500/10 inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3 h-3" /> Delete Forever
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'audits' && (
              <div className={`p-6 border space-y-4 ${cardClass}`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-amber-500" />
                    <h2 className="text-sm font-bold uppercase tracking-wider">
                      Complete Website Audit Log
                    </h2>
                  </div>

                  <select
                    aria-label="Filter audit logs by actor role"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className={`px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                  >
                    <option value="">All Actor Roles</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="MEMBER">MEMBER</option>
                    <option value="SUPERADMIN">SUPERADMIN</option>
                  </select>
                </div>

                <div className="space-y-2 max-h-[34rem] overflow-y-auto pr-1">
                  {auditLogs.map((log) => (
                    <div key={log.id} className={`p-3 border space-y-1 ${subCardClass}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-500">{log.action}</span>
                        <span className={`text-[11px] ${mutedText}`}>
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-xs">
                        Actor: @{log.actor?.username || 'system'} ({log.actorRole || log.actor?.role || 'N/A'})
                        {log.target ? ` -> Target: @${log.target.username} (${log.target.role})` : ''}
                        {log.entityType ? ` · Entity: ${log.entityType}:${log.entityId || ''}` : ''}
                      </div>
                      {log.metadata && (
                        <div className={`text-[11px] break-all ${mutedText}`}>
                          Details: {JSON.stringify(log.metadata)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'content' && (
              <div className="space-y-6">
                <SiteContentEditor
                  theme={theme}
                  onSessionExpired={refreshSession}
                  onSuccess={setActionMsg}
                  onError={setError}
                  onSaved={loadAll}
                />

                <AdminPostsModerationPanel
                  theme={theme}
                  onSessionExpired={refreshSession}
                  onSuccess={setActionMsg}
                  onError={setError}
                  onChanged={loadAll}
                />

                <AdminProfilesPanel
                  users={users}
                  theme={theme}
                  onSessionExpired={refreshSession}
                  onSuccess={setActionMsg}
                  onError={setError}
                />

                <div className={`p-6 border space-y-4 ${cardClass}`}>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-500" />
                    <h2 className="text-sm font-bold uppercase tracking-wider">
                      Mentorship Escalation Queue ({escalations.length})
                    </h2>
                  </div>
                  {escalations.map((ticket) => (
                    <div key={ticket.ticketId} className={`p-3 border space-y-2 ${subCardClass}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="text-xs font-bold">
                          {ticket.ticketId} · {ticket.domain} · @{ticket.memberUsername}
                        </div>
                        <select
                          value={ticket.status}
                          onChange={(e) => handleEscalationChange(ticket, e.target.value)}
                          className={`px-3 py-1 text-xs border focus:outline-none ${inputClass}`}
                        >
                          {ESCALATION_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className={`text-xs ${mutedText}`}>{ticket.doubt}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="space-y-6">
                <MemberProfileEditor theme={theme} onSessionExpired={refreshSession} />
                <MemberPostsPanel theme={theme} onSessionExpired={refreshSession} />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
