import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

export function getPortalPathForRole(role) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'MEMBER') return '/member';
  return '/login';
}

export function sanitizeReturnPath(candidate) {
  if (typeof candidate !== 'string') return null;
  if (!candidate.startsWith('/') || candidate.startsWith('//')) return null;
  if (candidate === '/member' || candidate === '/admin') return candidate;
  return null;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
