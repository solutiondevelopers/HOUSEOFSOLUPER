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
