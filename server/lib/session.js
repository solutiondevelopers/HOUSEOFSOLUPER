import crypto from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Generate a 256-bit random session token for the signed HttpOnly cookie.
 */
export function generateSessionToken() {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Hash a raw session token with SHA-256 before storing or querying in PostgreSQL.
 */
export function hashSessionToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function getSessionCookieOptions({ secure = env.cookieSecure } = {}) {
  return {
    httpOnly: true,
    signed: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: env.sessionTtlMs,
  };
}

export function getClearSessionCookieOptions({ secure = env.cookieSecure } = {}) {
  return {
    httpOnly: true,
    signed: true,
    sameSite: 'lax',
    secure,
    path: '/',
  };
}
