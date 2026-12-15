import crypto from 'node:crypto';
import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const rawPort = Number(process.env.PORT || 3001);
const rawTtlHours = Number(process.env.SESSION_TTL_HOURS || 168);
const rawAdminIdleMinutes = Number(process.env.ADMIN_IDLE_TIMEOUT_MINUTES || 20);

function resolveCookieSecure() {
  const raw = (process.env.COOKIE_SECURE || '').trim().toLowerCase();
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return isProduction;
}

function resolveSessionSecret() {
  const configured = (process.env.SESSION_SECRET || '').trim();
  if (configured.length >= 32) {
    return configured;
  }
  if (isProduction) {
    throw new Error(
      'SESSION_SECRET environment variable must be set to at least 32 characters in production.',
    );
  }
  // Ephemeral per-process CSPRNG secret for development/testing when SESSION_SECRET is unset.
  return crypto.randomBytes(32).toString('hex');
}

const rawCorsOrigins = (process.env.CORS_ALLOWED_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  nodeEnv,
  isProduction,
  cookieSecure: resolveCookieSecure(),
  port: Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 3001,
  databaseUrl: process.env.DATABASE_URL || '',
  sessionCookieName: (process.env.SESSION_COOKIE_NAME || 'soluper_sid').trim() || 'soluper_sid',
  sessionSecret: resolveSessionSecret(),
  sessionTtlHours: Number.isFinite(rawTtlHours) && rawTtlHours > 0 ? rawTtlHours : 168,
  adminIdleTimeoutMinutes:
    Number.isFinite(rawAdminIdleMinutes) && rawAdminIdleMinutes > 0 ? rawAdminIdleMinutes : 20,
  corsAllowedOrigins: rawCorsOrigins,
  get sessionTtlMs() {
    return this.sessionTtlHours * 60 * 60 * 1000;
  },
  get adminIdleTimeoutMs() {
    return this.adminIdleTimeoutMinutes * 60 * 1000;
  },
};
