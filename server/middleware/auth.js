import { env } from '../config/env.js';
import { prisma as defaultPrisma } from '../db/prisma.js';
import {
  getClearSessionCookieOptions,
  hashSessionToken,
} from '../lib/session.js';

const LAST_SEEN_THROTTLE_MS = 60 * 1000;

/**
 * Build auth middleware bound to a Prisma client (real singleton or test double).
 */
export function createAuthMiddleware(prisma = defaultPrisma) {
  /**
   * Load and verify the server-side session from the signed HttpOnly cookie,
   * reload the user and role from DB on every request, reject expired/revoked
   * sessions and inactive users, and safely update `lastSeenAt`.
   */
  async function requireAuth(req, res, next) {
    const rawToken = req.signedCookies?.[env.sessionCookieName];
    if (!rawToken || typeof rawToken !== 'string') {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();

    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            role: true,
            isActive: true,
          },
        },
      },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= now ||
      !session.user ||
      !session.user.isActive
    ) {
      res.clearCookie(env.sessionCookieName, getClearSessionCookieOptions());
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (now.getTime() - new Date(session.lastSeenAt).getTime() >= LAST_SEEN_THROTTLE_MS) {
      try {
        await prisma.session.update({
          where: { id: session.id },
          data: { lastSeenAt: now },
        });
      } catch {
        // Non-fatal: do not break an authenticated request if lastSeenAt update fails concurrently.
      }
    }

    req.sessionId = session.id;
    req.user = {
      id: session.user.id,
      username: session.user.username,
      displayName: session.user.displayName,
      role: session.user.role,
    };

    return next();
  }

  /**
   * Require the database-loaded `req.user.role` to match one of `allowedRoles`.
   */
  function requireRole(...allowedRoles) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Insufficient permissions.' });
      }
      return next();
    };
  }

  return { requireAuth, requireRole };
}

const defaultMiddleware = createAuthMiddleware(defaultPrisma);
export const requireAuth = defaultMiddleware.requireAuth;
export const requireRole = defaultMiddleware.requireRole;
