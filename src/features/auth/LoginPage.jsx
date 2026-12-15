import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getPortalPathForRole, useAuth } from '../../context/authState';

/**
 * Login page with strictly username, password, and submit button.
 * Redirects automatically based only on the server-returned user role.
 */
export default function LoginPage({ theme = 'dark' }) {
  const { user, loading, login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && user) {
    return <Navigate to={getPortalPathForRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    clearSessionNotice();
    setSubmitting(true);

    try {
      const { redirectTo } = await login({ username, password });
      setPassword('');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setSubmitting(false);
    }
  };

  const cardClass =
    theme === 'bot'
      ? 'bg-black/90 border-green-900 rounded-none shadow-[0_0_30px_rgba(34,197,94,0.15)]'
      : theme === 'light'
        ? 'bg-white/95 rounded-3xl border-slate-200 shadow-2xl'
        : 'bg-slate-900/95 rounded-3xl border-slate-800 shadow-2xl';

  const inputClass =
    theme === 'bot'
      ? 'border-green-800 text-green-400 rounded-none focus:border-green-500 font-mono'
      : theme === 'light'
        ? 'border-slate-200 text-slate-900 rounded-xl focus:border-amber-500'
        : 'border-slate-800 text-white rounded-xl focus:border-amber-500';

  const labelClass = theme === 'bot' ? 'text-green-700' : 'text-slate-400';

  return (
    <section className="min-h-screen pt-32 pb-24 flex items-center justify-center bg-transparent relative z-10 px-6">
      <div className={`w-full max-w-md p-8 backdrop-blur-md border transition-all duration-500 ${cardClass}`}>
        <div className="text-center mb-8">
          <img
            src="/my-logo.png"
            alt="Solution Developers"
            className="w-16 h-16 object-contain mx-auto mb-4"
          />
          <h1
            className={`text-2xl font-bold uppercase tracking-wider ${
              theme === 'bot'
                ? 'text-green-400 font-mono'
                : theme === 'light'
                  ? 'text-slate-900'
                  : 'text-white'
            }`}
          >
            Soluper Portal
          </h1>
          <p className={`text-xs mt-2 ${theme === 'bot' ? 'text-green-800 font-mono' : 'text-slate-500'}`}>
            Sign in with your provisioned account
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className={`mb-5 px-4 py-3 text-xs border ${
              theme === 'bot'
                ? 'border-red-700 bg-red-950/40 text-red-400 font-mono'
                : 'border-red-500/30 bg-red-500/10 text-red-400 rounded-xl'
            }`}
          >
            {error}
          </div>
        )}

        {!error && sessionNotice && (
          <div
            role="status"
            className={`mb-5 px-4 py-3 text-xs border ${
              theme === 'bot'
                ? 'border-amber-700 bg-amber-950/30 text-amber-300 font-mono'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-400 rounded-xl'
            }`}
          >
            {sessionNotice}
          </div>
        )}

        {loading ? (
          <p className={`text-center text-xs py-6 ${theme === 'bot' ? 'text-green-500 font-mono' : 'text-slate-400'}`}>
            Checking session status...
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="login-username"
                className={`block text-xs uppercase tracking-widest font-bold mb-2 ${labelClass}`}
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                name="username"
                autoComplete="username"
                required
                className={`w-full px-4 py-3 text-sm focus:outline-none transition-colors bg-transparent border ${inputClass}`}
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className={`block text-xs uppercase tracking-widest font-bold mb-2 ${labelClass}`}
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                name="password"
                autoComplete="current-password"
                required
                className={`w-full px-4 py-3 text-sm focus:outline-none transition-colors bg-transparent border ${inputClass}`}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-3.5 mt-2 text-xs font-bold uppercase tracking-wider transition-all duration-300 hover:scale-[1.02] active:scale-95 disabled:opacity-50 ${
                theme === 'bot'
                  ? 'bg-green-500 text-black font-mono border-none hover:shadow-[0_0_15px_rgba(34,197,94,0.4)]'
                  : 'bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-lg shadow-amber-500/20'
              }`}
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
