import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { normalizeUsername } from '../lib/validation.js';

/**
 * Create login rate limiters keyed by client IP and normalized target username.
 */
export function createLoginRateLimiters({
  ipMax = 30,
  usernameMax = 10,
  windowMs = 15 * 60 * 1000,
} = {}) {
  const byIp = rateLimit({
    windowMs,
    max: ipMax,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || '127.0.0.1'),
    message: { error: 'Too many login attempts. Please try again later.' },
  });

  const byUsername = rateLimit({
    windowMs,
    max: usernameMax,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => {
      const username = normalizeUsername(req.body?.username);
      if (username) return `user:${username}`;
      return `ip:${ipKeyGenerator(req.ip || '127.0.0.1')}`;
    },
    message: { error: 'Too many login attempts for this account. Please try again later.' },
  });

  return [byIp, byUsername];
}

/**
 * Create a per-user rate limiter for self-service password changes.
 * Must run after `requireAuth` so `req.user.id` is authoritative.
 */
export function createPasswordChangeRateLimiter({
  max = 10,
  windowMs = 15 * 60 * 1000,
} = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => {
      if (req.user?.id) return `user:${req.user.id}`;
      return `ip:${ipKeyGenerator(req.ip || '127.0.0.1')}`;
    },
    message: { error: 'Too many password change attempts. Please try again later.' },
  });
}
