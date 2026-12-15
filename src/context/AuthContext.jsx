import React, { useCallback, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginWithCredentials,
  logoutSession,
} from '../api/auth';
import { AuthContext, getPortalPathForRole } from './authState';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshSession = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
      return currentUser;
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
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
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
    const result = await loginWithCredentials({ username, password });
    const authenticatedUser = result?.user ?? null;
    setUser(authenticatedUser);
    return {
      user: authenticatedUser,
      redirectTo: getPortalPathForRole(authenticatedUser?.role),
    };
  }, []);

  const logout = useCallback(async () => {
    setError('');
    try {
      await logoutSession();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        refreshSession,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
