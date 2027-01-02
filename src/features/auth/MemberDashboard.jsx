import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, GraduationCap, LogOut, MessageSquare, Shield } from 'lucide-react';
import { fetchMemberDashboard } from '../../api/auth';
import { useAuth } from '../../context/authState';
import MemberProfileEditor from './MemberProfileEditor';
import MemberPostsPanel from './MemberPostsPanel';
import MemberSecurityPanel from './MemberSecurityPanel';

export default function MemberDashboard({ theme = 'dark' }) {
  const { user, logout, refreshSession } = useAuth();
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    fetchMemberDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch(async (err) => {
        if (!active) return;
        if (err.status === 401) {
          await refreshSession();
          return;
        }
        setError(err.message || 'Unable to load member workspace.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshSession]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const cardClass =
    theme === 'bot'
      ? 'bg-black/90 border-green-900 rounded-none text-green-400 font-mono'
      : theme === 'light'
        ? 'bg-white/95 border-slate-200 rounded-2xl text-slate-900 shadow-lg'
        : 'bg-slate-900/90 border-slate-800 rounded-2xl text-white shadow-xl';

  const mutedText = theme === 'bot' ? 'text-green-700' : 'text-slate-400';

  return (
    <section className="min-h-screen pt-28 pb-24 px-6 relative z-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className={`p-6 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${cardClass}`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield className={`w-4 h-4 ${theme === 'bot' ? 'text-green-400' : 'text-amber-500'}`} />
              <span className={`text-xs uppercase tracking-widest font-bold ${mutedText}`}>
                Member Portal
              </span>
            </div>
            <h1 className="text-2xl font-bold">
              Welcome, {dashboard?.profile?.displayName || user?.displayName}
            </h1>
            <p className={`text-xs mt-1 ${mutedText}`}>
              @{dashboard?.profile?.username || user?.username} · Role: {dashboard?.profile?.role || user?.role}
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

        {loading ? (
          <div className={`p-8 border text-center text-sm ${cardClass}`}>
            Loading member workspace...
          </div>
        ) : (
          <>
            <MemberProfileEditor theme={theme} onSessionExpired={refreshSession} />

            <MemberPostsPanel theme={theme} onSessionExpired={refreshSession} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className={`p-6 border space-y-4 ${cardClass}`}>
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-amber-500" />
                  <h2 className="text-base font-bold uppercase tracking-wider">Club Projects</h2>
                </div>
                <div className="space-y-3">
                  {(dashboard?.clubProjects || []).map((proj) => (
                    <div
                      key={proj.title}
                      className={`p-3 border ${
                        theme === 'bot'
                          ? 'border-green-900 bg-green-950/15'
                          : theme === 'light'
                            ? 'border-slate-200 bg-slate-50 rounded-xl'
                            : 'border-slate-800 bg-slate-950/50 rounded-xl'
                      }`}
                    >
                      <div className="text-sm font-semibold">{proj.title}</div>
                      <p className={`text-xs mt-1 ${mutedText}`}>{proj.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`p-6 border space-y-4 ${cardClass}`}>
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-amber-500" />
                  <h2 className="text-base font-bold uppercase tracking-wider">Mentorship Tracks</h2>
                </div>
                <p className={`text-xs ${mutedText}`}>
                  Use the Solupers Mentorship widget in the bottom-left corner to chat with a domain mentor or escalate a doubt.
                </p>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {(dashboard?.domains || []).map((domain) => (
                    <div
                      key={domain.id}
                      className={`p-3 border ${
                        theme === 'bot'
                          ? 'border-green-900 bg-green-950/15'
                          : theme === 'light'
                            ? 'border-slate-200 bg-slate-50 rounded-xl'
                            : 'border-slate-800 bg-slate-950/50 rounded-xl'
                      }`}
                    >
                      <div className="text-xs font-bold uppercase tracking-wider">{domain.id}</div>
                      <div className={`text-xs mt-0.5 ${mutedText}`}>{domain.tagline}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className={`p-6 border space-y-4 ${cardClass}`}>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-500" />
                <h2 className="text-base font-bold uppercase tracking-wider">My Escalated Doubts</h2>
              </div>
              {!dashboard?.myEscalations?.length ? (
                <p className={`text-xs ${mutedText}`}>
                  No mentorship escalation tickets submitted yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {dashboard.myEscalations.map((ticket) => (
                    <div
                      key={ticket.ticketId}
                      className={`p-3 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
                        theme === 'bot'
                          ? 'border-green-900 bg-green-950/15'
                          : theme === 'light'
                            ? 'border-slate-200 bg-slate-50 rounded-xl'
                            : 'border-slate-800 bg-slate-950/50 rounded-xl'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">
                          {ticket.ticketId} · {ticket.domain} ({ticket.assignedLead})
                        </div>
                        <p className={`text-xs mt-1 ${mutedText}`}>{ticket.doubt}</p>
                        {ticket.moderatorNote && (
                          <p className="text-xs mt-1 text-amber-500">
                            Lead note: {ticket.moderatorNote}
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] font-bold uppercase px-2.5 py-1 border border-amber-500/30 text-amber-500 rounded-full self-start">
                        {ticket.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <MemberSecurityPanel
              theme={theme}
              username={dashboard?.profile?.username || user?.username || ''}
              onSessionExpired={refreshSession}
            />
          </>
        )}
      </div>
    </section>
  );
}
