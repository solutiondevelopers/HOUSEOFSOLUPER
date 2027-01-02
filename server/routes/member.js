import express from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma as defaultPrisma } from '../db/prisma.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import {
  generateSessionToken,
  getSessionCookieOptions,
  hashSessionToken,
} from '../lib/session.js';
import { validatePasswordStrength } from '../lib/validation.js';
import { getDomainsOverview, listMemberEscalations } from '../mentorshipEngine.js';
import {
  requireAuth as defaultRequireAuth,
  requireRole as defaultRequireRole,
} from '../middleware/auth.js';
import { createPasswordChangeRateLimiter } from '../middleware/rateLimit.js';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.').max(128),
    newPassword: z.string().min(1, 'New password is required.').max(128),
    confirmPassword: z.string().min(1, 'Please confirm your new password.').max(128),
  })
  .strict();

export function createMemberRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
  requireRole = defaultRequireRole,
  passwordChangeRateLimiter = createPasswordChangeRateLimiter(),
} = {}) {
  const router = express.Router();

  router.use(requireAuth, requireRole('SUPERADMIN', 'ADMIN', 'MEMBER'));

  router.get('/dashboard', async (req, res) => {
    const [myEscalations, domainsOverview] = await Promise.all([
      listMemberEscalations(req.user.id, { prisma }),
      Promise.resolve(getDomainsOverview()),
    ]);

    return res.status(200).json({
      profile: {
        id: req.user.id,
        username: req.user.username,
        displayName: req.user.displayName,
        role: req.user.role,
      },
      portal: {
        title: 'Soluper Member Workspace',
        mentorshipAccess: true,
        canEscalateDoubts: true,
      },
      clubProjects: domainsOverview.projects,
      domains: domainsOverview.domains.map((d) => ({
        id: d.id,
        tagline: d.tagline,
        mentors: d.mentors,
      })),
      myEscalations,
    });
  });

  router.post(
    '/password',
    requireRole('MEMBER'),
    passwordChangeRateLimiter,
    async (req, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues?.[0];
      return res.status(400).json({
        error: firstIssue?.message || 'Invalid password change payload.',
      });
    }

    const { currentPassword, newPassword, confirmPassword } = parsed.data;

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        error: 'New password and confirm password do not match.',
      });
    }

    const strengthResult = validatePasswordStrength(newPassword, req.user.username);
    if (!strengthResult.valid) {
      return res.status(400).json({ error: strengthResult.error });
    }

    if (newPassword === currentPassword) {
      return res.status(400).json({
        error: 'New password must be different from your current password.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        username: true,
        role: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const currentPasswordValid = await verifyPassword(user.passwordHash, currentPassword);
    if (!currentPasswordValid) {
      return res.status(400).json({
        error: 'Current password is incorrect.',
        code: 'INVALID_CURRENT_PASSWORD',
      });
    }

    const newPasswordHash = await hashPassword(newPassword);
    const rawToken = generateSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + env.sessionTtlMs);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: newPasswordHash },
        select: { id: true },
      });

      const revoked = await tx.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      });

      await tx.session.create({
        data: {
          tokenHash,
          userId: user.id,
          expiresAt,
          lastSeenAt: now,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          actorRole: user.role,
          action: 'USER_PASSWORD_CHANGED',
          targetUserId: user.id,
          entityType: 'USER',
          entityId: user.id,
          metadata: {
            source: 'self_service',
            previousSessionsRevoked: revoked?.count ?? 0,
            currentSessionRotated: true,
          },
        },
      });
    });

    res.cookie(env.sessionCookieName, rawToken, getSessionCookieOptions());

    return res.status(200).json({
      message: 'Password updated successfully. All other active sessions have been signed out.',
    });
  });

  return router;
}

export const memberRouter = createMemberRouter();
