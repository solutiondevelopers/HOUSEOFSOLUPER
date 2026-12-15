import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchSessionState,
  loginWithCredentials,
  logoutSession,
} from '../api/auth';
import {
  AuthContext,
  DEFAULT_ADMIN_IDLE_TIMEOUT_MS,
  getPortalPathForRole,
} from './authState';

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'];
const MAX_KEEPALIVE_INTERVAL_MS = 5 * 60 * 1000;

function formatIdleLogoutNotice(timeoutMs) {
  if (!Number.isFinite(timeoutMs) || timeoutMs < 60_000) {
    return 'Admin session signed out automatically due to inactivity.';
  }
  const minutes = Math.round(timeoutMs / 60_000);
  return `Admin session signed out automatically after ${minutes} minute${minutes === 1 ? '' : 's'} of inactivity.`;
}

export function AuthProvider({ children, adminIdleTimeoutMs: overrideIdleTimeoutMs }) {
  const [user, setUser] = useState(null);
  const [serverIdleTimeoutMs, setServerIdleTimeoutMs] = useState(DEFAULT_ADMIN_IDLE_TIMEOUT_MS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionNotice, setSessionNotice] = useState('');

  const lastActivityAtRef = useRef(0);
  const lastKeepAliveAtRef = useRef(0);
  const autoLoggingOutRef = useRef(false);

  const effectiveAdminIdleTimeoutMs =
    typeof overrideIdleTimeoutMs === 'number' && overrideIdleTimeoutMs > 0
      ? overrideIdleTimeoutMs
      : serverIdleTimeoutMs;

  const clearSessionNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  const refreshSession = useCallback(async (explicitNotice = '') => {
    setLoading(true);
    setError('');
    try {
      const state = await fetchSessionState();
      setUser(state.user);
      if (state.idleTimeoutMs) {
        setServerIdleTimeoutMs(state.idleTimeoutMs);
      }
      if (!state.user && (explicitNotice || state.expiredNotice)) {
        setSessionNotice(explicitNotice || state.expiredNotice);
      }
      return state.user;
    } catch (err) {
      setUser(null);
      setError(err.message || 'Unable to check authentication status.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchSessionState()
      .then((state) => {
        if (!active) return;
        setUser(state.user);
        if (state.idleTimeoutMs) {
          setServerIdleTimeoutMs(state.idleTimeoutMs);
        }
        if (!state.user && state.expiredNotice) {
          setSessionNotice(state.expiredNotice);
        }
      })
      .catch((err) => {
        if (active) {
          setUser(null);
          setError(err.message || 'Unable to verify session.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ username, password }) => {
    setError('');
    setSessionNotice('');
    const result = await loginWithCredentials({ username, password });
    const authenticatedUser = result?.user ?? null;
    if (typeof result?.idleTimeoutMs === 'number' && result.idleTimeoutMs > 0) {
      setServerIdleTimeoutMs(result.idleTimeoutMs);
    }
    autoLoggingOutRef.current = false;
    lastActivityAtRef.current = Date.now();
    lastKeepAliveAtRef.current = Date.now();
    setUser(authenticatedUser);
    return {
      user: authenticatedUser,
      redirectTo: getPortalPathForRole(authenticatedUser?.role),
    };
  }, []);

  const logout = useCallback(async () => {
    setError('');
    setSessionNotice('');
    autoLoggingOutRef.current = false;
    try {
      await logoutSession();
    } finally {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (user?.role !== 'ADMIN' || effectiveAdminIdleTimeoutMs <= 0) {
      return undefined;
    }

    let active = true;
    let timerId = null;
    const now = Date.now();
    lastActivityAtRef.current = now;
    lastKeepAliveAtRef.current = now;
    autoLoggingOutRef.current = false;

    const performAutoLogout = async (noticeText) => {
      if (!active || autoLoggingOutRef.current) return;
      autoLoggingOutRef.current = true;
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      try {
        await logoutSession();
      } catch {
        // Session may already be expired/revoked on the server; still clear local state.
      }
      if (!active) return;
      setUser(null);
      setSessionNotice(noticeText || formatIdleLogoutNotice(effectiveAdminIdleTimeoutMs));
    };

    const scheduleIdleTimer = () => {
      if (!active || autoLoggingOutRef.current) return;
      if (timerId !== null) {
        clearTimeout(timerId);
      }
      const elapsed = Date.now() - lastActivityAtRef.current;
      const remaining = effectiveAdminIdleTimeoutMs - elapsed;
      if (remaining <= 0) {
        void performAutoLogout();
        return;
      }
      timerId = setTimeout(() => {
        const currentElapsed = Date.now() - lastActivityAtRef.current;
        if (currentElapsed >= effectiveAdminIdleTimeoutMs) {
          void performAutoLogout();
        } else {
          scheduleIdleTimer();
        }
      }, remaining);
    };

    const keepAliveIntervalMs = Math.min(
      MAX_KEEPALIVE_INTERVAL_MS,
      Math.max(1000, Math.floor(effectiveAdminIdleTimeoutMs / 2)),
    );

    const handleActivity = () => {
      if (!active || autoLoggingOutRef.current) return;
      const currentTime = Date.now();
      lastActivityAtRef.current = currentTime;
      scheduleIdleTimer();

      if (currentTime - lastKeepAliveAtRef.current >= keepAliveIntervalMs) {
        lastKeepAliveAtRef.current = currentTime;
        fetchSessionState()
          .then((state) => {
            if (!active) return;
            if (!state.user) {
              void performAutoLogout(state.expiredNotice);
            }
          })
          .catch(() => {
            // Keep local idle timer running even if a background keep-alive fails transiently.
          });
      }
    };

    const handleVisibilityOrFocus = () => {
      if (!active || autoLoggingOutRef.current) return;
      if (document.visibilityState && document.visibilityState !== 'visible') {
        return;
      }
      if (Date.now() - lastActivityAtRef.current >= effectiveAdminIdleTimeoutMs) {
        void performAutoLogout();
      }
    };

    scheduleIdleTimer();
    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true });
    }
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      active = false;
      if (timerId !== null) {
        clearTimeout(timerId);
      }
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity);
      }
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [user?.id, user?.role, effectiveAdminIdleTimeoutMs]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        sessionNotice,
        clearSessionNotice,
        adminIdleTimeoutMs: effectiveAdminIdleTimeoutMs,
        refreshSession,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
