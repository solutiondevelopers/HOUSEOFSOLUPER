import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  KeyRound,
  LogOut,
  MessageSquareWarning,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  createAdminUser,
  fetchAdminDashboard,
  fetchAdminEscalations,
  fetchAdminUsers,
  updateAdminEscalation,
  updateAdminUser,
} from '../../api/auth';
import { useAuth } from '../../context/authState';
import AdminPostsModerationPanel from './AdminPostsModerationPanel';
import AdminProfilesPanel from './AdminProfilesPanel';
import MemberPostsPanel from './MemberPostsPanel';
import SiteContentEditor from './SiteContentEditor';

const ESCALATION_STATUSES = [
  'Queued for Mentor Review',
  'In Review',
  'Resolved',
  'Dismissed',
];

export default function AdminDashboard({ theme = 'dark' }) {
  const { user, logout, refreshSession, adminIdleTimeoutMs } = useAuth();
  const navigate = useNavigate();
  const idleMinutes = Math.max(1, Math.round((adminIdleTimeoutMs || 20 * 60 * 1000) / 60_000));

  const [summary, setSummary] = useState(null);
  const [users, setUsers] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const [newUser, setNewUser] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'MEMBER',
  });
  const [creating, setCreating] = useState(false);

  const [resetTargetId, setResetTargetId] = useState(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [notesByTicket, setNotesByTicket] = useState({});

  const loadAdminData = useCallback(async () => {
    setError('');
    try {
      const [dashData, usersData, escalationsData] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminUsers(),
        fetchAdminEscalations(),
      ]);
      setSummary(dashData.summary || null);
      setUsers(usersData.users || []);
      const tickets = escalationsData.escalations || [];
      setEscalations(tickets);
      setNotesByTicket(
        Object.fromEntries(
          tickets.map((ticket) => [ticket.ticketId, ticket.moderatorNote || '']),
        ),
      );
    } catch (err) {
      if (err.status === 401) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setError(err.message || 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [refreshSession]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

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
      setActionMsg(`Provisioned ${res.user.role} account "@${res.user.username}".`);
      await loadAdminData();
    } catch (err) {
      if (err.status === 401) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setError(err.message || 'Unable to provision user.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (target) => {
    setError('');
    setActionMsg('');
    try {
      await updateAdminUser(target.id, { isActive: !target.isActive });
      setActionMsg(
        `Updated "@${target.username}" status to ${!target.isActive ? 'active' : 'inactive'}.`,
      );
      await loadAdminData();
    } catch (err) {
      if (err.status === 401) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setError(err.message || 'Unable to update user status.');
    }
  };

  const handlePasswordResetSubmit = async (e, target) => {
    e.preventDefault();
    setError('');
    setActionMsg('');
    try {
      await updateAdminUser(target.id, { password: resetPasswordValue });
      setResetTargetId(null);
      setResetPasswordValue('');
      setActionMsg(`Reset password and revoked active sessions for "@${target.username}".`);
      await loadAdminData();
    } catch (err) {
      if (err.status === 401) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setError(err.message || 'Unable to reset user password.');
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
      await loadAdminData();
    } catch (err) {
      if (err.status === 401) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setError(err.message || 'Unable to update escalation ticket.');
    }
  };

  const handleSaveModeratorNote = async (ticket) => {
    setError('');
    setActionMsg('');
    try {
      await updateAdminEscalation(ticket.ticketId, {
        status: ticket.status,
        moderatorNote: notesByTicket[ticket.ticketId] ?? '',
      });
      setActionMsg(`Saved moderator note for ticket ${ticket.ticketId}.`);
      await loadAdminData();
    } catch (err) {
      if (err.status === 401) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setError(err.message || 'Unable to save moderator note.');
    }
  };

  const cardClass =
    theme === 'bot'
      ? 'bg-black/90 border-green-900 rounded-none text-green-400 font-mono'
      : theme === 'light'
        ? 'bg-white/95 border-slate-200 rounded-2xl text-slate-900 shadow-lg'
        : 'bg-slate-900/90 border-slate-800 rounded-2xl text-white shadow-xl';

  const inputClass =
    theme === 'bot'
      ? 'border-green-800 bg-black text-green-400 rounded-none focus:border-green-500 font-mono'
      : theme === 'light'
        ? 'border-slate-200 bg-white text-slate-900 rounded-xl focus:border-amber-500'
        : 'border-slate-700 bg-slate-950 text-white rounded-xl focus:border-amber-500';

  const mutedText = theme === 'bot' ? 'text-green-700' : 'text-slate-400';

  return (
    <section className="min-h-screen pt-28 pb-24 px-6 relative z-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className={`p-6 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${cardClass}`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ShieldAlert className={`w-4 h-4 ${theme === 'bot' ? 'text-green-400' : 'text-amber-500'}`} />
              <span className={`text-xs uppercase tracking-widest font-bold ${mutedText}`}>
                Admin Console
              </span>
            </div>
            <h1 className="text-2xl font-bold">
              Operations &amp; Access Control
            </h1>
            <p className={`text-xs mt-1 ${mutedText}`}>
              Signed in as {user?.displayName} (@{user?.username}) · {user?.role} · Auto-logout after {idleMinutes} min inactivity
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all disabled:opacity-50 ${
              theme === 'bot'
                ? 'border-green-500 text-green-400 hover:bg-green-950/40 rounded-none'
                : 'bg-amber-600 hover:bg-amber-500 border-amber-600 text-white rounded-xl'
            }`}
          >
            <LogOut className="w-4 h-4" />
            {signingOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className={`p-4 border text-xs ${
              theme === 'bot'
                ? 'border-red-700 bg-red-950/40 text-red-400 font-mono'
                : 'border-red-500/30 bg-red-500/10 text-red-400 rounded-xl'
            }`}
          >
            {error}
          </div>
        )}

        {actionMsg && (
          <div
            className={`p-4 border text-xs ${
              theme === 'bot'
                ? 'border-green-700 bg-green-950/30 text-green-400 font-mono'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 rounded-xl'
            }`}
          >
            {actionMsg}
          </div>
        )}

        {loading ? (
          <div className={`p-8 border text-center text-sm ${cardClass}`}>
            Loading admin dashboard...
          </div>
        ) : (
          <>
            {summary && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                {[
                  ['Total Users', summary.totalUsers],
                  ['Active Admins', summary.activeAdmins],
                  ['Active Members', summary.activeMembers],
                  ['Active Sessions', summary.activeSessions],
                  ['Open Escalations', summary.openEscalations ?? 0],
                ].map(([label, val]) => (
                  <div key={label} className={`p-4 border ${cardClass}`}>
                    <div className={`text-[11px] uppercase tracking-wider ${mutedText}`}>{label}</div>
                    <div className="text-2xl font-bold mt-1">{val}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form onSubmit={handleCreateUser} className={`p-6 border space-y-4 ${cardClass}`}>
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-amber-500" />
                  <h2 className="text-sm font-bold uppercase tracking-wider">Provision Account</h2>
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
                    className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                    value={newUser.username}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    placeholder="new.member"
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
                    className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                    value={newUser.displayName}
                    onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })}
                    placeholder="Alex Soluper"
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
                    className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="12+ chars, mixed classes"
                  />
                </div>

                <div>
                  <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
                    Role (Member Allotment Only)
                  </label>
                  <select
                    aria-label="Provision account role"
                    className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                    value="MEMBER"
                    onChange={() => setNewUser((p) => ({ ...p, role: 'MEMBER' }))}
                  >
                    <option value="MEMBER">MEMBER</option>
                  </select>
                  <p className={`text-[10px] mt-1 ${mutedText}`}>
                    Admins can allot &amp; manage MEMBER access only. Superadmin manages Admin/Superadmin roles.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className={`w-full py-2.5 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 ${
                    theme === 'bot'
                      ? 'bg-green-500 text-black'
                      : 'bg-amber-600 hover:bg-amber-500 text-white rounded-xl'
                  }`}
                >
                  {creating ? 'Provisioning...' : 'Create User'}
                </button>
              </form>

              <div className={`lg:col-span-2 p-6 border space-y-4 ${cardClass}`}>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-500" />
                  <h2 className="text-sm font-bold uppercase tracking-wider">User Directory</h2>
                </div>

                <div className="space-y-2.5 max-h-[28rem] overflow-y-auto pr-1">
                  {users.map((account) => (
                    <div
                      key={account.id}
                      className={`p-3 border space-y-2.5 ${
                        theme === 'bot'
                          ? 'border-green-900 bg-green-950/15'
                          : theme === 'light'
                            ? 'border-slate-200 bg-slate-50 rounded-xl'
                            : 'border-slate-800 bg-slate-950/50 rounded-xl'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold">
                            {account.displayName}{' '}
                            <span className={`text-xs ${mutedText}`}>@{account.username}</span>
                          </div>
                          <div className={`text-[11px] mt-0.5 ${mutedText}`}>
                            Role: {account.role} · Status: {account.isActive ? 'Active' : 'Disabled'}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={account.role !== 'MEMBER'}
                            onClick={() => handleToggleActive(account)}
                            className="px-2.5 py-1 text-[11px] font-bold uppercase border border-slate-500/40 rounded-lg hover:bg-slate-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {account.isActive ? 'Disable' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            disabled={account.role !== 'MEMBER'}
                            onClick={() => {
                              setResetTargetId((prev) => (prev === account.id ? null : account.id));
                              setResetPasswordValue('');
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold uppercase border border-slate-500/40 rounded-lg hover:bg-slate-500/10 inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <KeyRound className="w-3 h-3" />
                            Reset Password
                          </button>
                        </div>
                      </div>

                      {resetTargetId === account.id && (
                        <form
                          onSubmit={(e) => handlePasswordResetSubmit(e, account)}
                          className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-500/20"
                        >
                          <input
                            type="password"
                            required
                            minLength={12}
                            aria-label={`New password for ${account.username}`}
                            placeholder="New 12+ char password"
                            value={resetPasswordValue}
                            onChange={(e) => setResetPasswordValue(e.target.value)}
                            className={`flex-1 px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white rounded-lg"
                          >
                            Save Password
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <SiteContentEditor
              theme={theme}
              onSessionExpired={refreshSession}
              onSuccess={setActionMsg}
              onError={setError}
            />

            <MemberPostsPanel theme={theme} onSessionExpired={refreshSession} />

            <AdminPostsModerationPanel
              theme={theme}
              onSessionExpired={refreshSession}
              onSuccess={setActionMsg}
              onError={setError}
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
                <MessageSquareWarning className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-bold uppercase tracking-wider">
                  Mentorship Escalation Queue
                </h2>
              </div>

              {escalations.length === 0 ? (
                <p className={`text-xs ${mutedText}`}>No escalation tickets queued.</p>
              ) : (
                <div className="space-y-3">
                  {escalations.map((ticket) => (
                    <div
                      key={ticket.ticketId}
                      className={`p-4 border space-y-3 ${
                        theme === 'bot'
                          ? 'border-green-900 bg-green-950/15'
                          : theme === 'light'
                            ? 'border-slate-200 bg-slate-50 rounded-xl'
                            : 'border-slate-800 bg-slate-950/50 rounded-xl'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold">
                            {ticket.ticketId} · {ticket.domain} · {ticket.memberName} (@{ticket.memberUsername})
                          </div>
                          <p className={`text-xs mt-1 ${mutedText}`}>{ticket.doubt}</p>
                        </div>

                        <select
                          aria-label={`Status for ${ticket.ticketId}`}
                          value={ticket.status}
                          onChange={(e) => handleEscalationChange(ticket, e.target.value)}
                          className={`px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                        >
                          {ESCALATION_STATUSES.map((statusOption) => (
                            <option key={statusOption} value={statusOption}>
                              {statusOption}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          aria-label={`Moderator note for ${ticket.ticketId}`}
                          placeholder="Add moderator review note..."
                          value={notesByTicket[ticket.ticketId] ?? ''}
                          onChange={(e) =>
                            setNotesByTicket((prev) => ({
                              ...prev,
                              [ticket.ticketId]: e.target.value,
                            }))
                          }
                          className={`flex-1 px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveModeratorNote(ticket)}
                          className="px-3 py-1.5 text-xs font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
