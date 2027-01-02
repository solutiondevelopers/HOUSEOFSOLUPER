import express from 'express';
import { z } from 'zod';
import { prisma as defaultPrisma } from '../db/prisma.js';
import { hashPassword } from '../lib/password.js';
import {
  validateDisplayName,
  validatePasswordStrength,
  validateUsername,
} from '../lib/validation.js';
import {
  requireAuth as defaultRequireAuth,
  requireRole as defaultRequireRole,
} from '../middleware/auth.js';

const USER_PUBLIC_SELECT = {
  id: true,
  username: true,
  displayName: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
};

const createUserSchema = z
  .object({
    username: z.string().min(1).max(64),
    displayName: z.string().min(1).max(80),
    password: z.string().min(1).max(128),
    role: z.enum(['SUPERADMIN', 'ADMIN', 'MEMBER']),
  })
  .strict();

const updateUserSchema = z
  .object({
    displayName: z.string().min(1).max(80).optional(),
    isActive: z.boolean().optional(),
    role: z.enum(['SUPERADMIN', 'ADMIN', 'MEMBER']).optional(),
    password: z.string().min(1).max(128).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function createAdminUsersRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
  requireRole = defaultRequireRole,
} = {}) {
  const router = express.Router();

  router.use(requireAuth, requireRole('ADMIN', 'SUPERADMIN'));

  router.get('/', async (_req, res) => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: USER_PUBLIC_SELECT,
    });
    return res.status(200).json({ users });
  });

  router.post('/', async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid user provisioning payload.' });
    }

    if (req.user.role !== 'SUPERADMIN' && parsed.data.role !== 'MEMBER') {
      return res.status(403).json({
        error: 'Only SUPERADMIN can allot ADMIN or SUPERADMIN positions.',
      });
    }

    const usernameResult = validateUsername(parsed.data.username);
    if (!usernameResult.valid) {
      return res.status(400).json({ error: usernameResult.error });
    }

    const displayNameResult = validateDisplayName(parsed.data.displayName);
    if (!displayNameResult.valid) {
      return res.status(400).json({ error: displayNameResult.error });
    }

    const passwordResult = validatePasswordStrength(
      parsed.data.password,
      usernameResult.username,
    );
    if (!passwordResult.valid) {
      return res.status(400).json({ error: passwordResult.error });
    }

    const passwordHash = await hashPassword(parsed.data.password);

    try {
      const createdUser = await prisma.$transaction(
        async (tx) => {
          const existing = await tx.user.findUnique({
            where: { username: usernameResult.username },
            select: { id: true },
          });

          if (existing) {
            throw new HttpError(409, 'Username is already taken.');
          }

          const user = await tx.user.create({
            data: {
              username: usernameResult.username,
              displayName: displayNameResult.displayName,
              passwordHash,
              role: parsed.data.role,
              isActive: true,
            },
            select: USER_PUBLIC_SELECT,
          });

          await tx.auditLog.create({
            data: {
              actorUserId: req.user.id,
              actorRole: req.user.role,
              action: 'ADMIN_USER_CREATED',
              targetUserId: user.id,
              entityType: 'USER',
              entityId: user.id,
              afterState: {
                username: user.username,
                displayName: user.displayName,
                role: user.role,
                isActive: user.isActive,
              },
              metadata: {
                username: user.username,
                role: user.role,
                allottedByUsername: req.user.username,
                allottedByRole: req.user.role,
              },
            },
          });

          return user;
        },
        { isolationLevel: 'Serializable' },
      );

      return res.status(201).json({ user: createdUser });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      if (err?.code === 'P2002') {
        return res.status(409).json({ error: 'Username is already taken.' });
      }
      throw err;
    }
  });

  router.patch('/:id', async (req, res) => {
    const targetId = (req.params.id || '').trim();
    if (!targetId) {
      return res.status(400).json({ error: 'User ID is required.' });
    }

    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid user update payload.' });
    }

    const updates = {};

    if (parsed.data.displayName !== undefined) {
      const displayNameResult = validateDisplayName(parsed.data.displayName);
      if (!displayNameResult.valid) {
        return res.status(400).json({ error: displayNameResult.error });
      }
      updates.displayName = displayNameResult.displayName;
    }

    if (parsed.data.role !== undefined) {
      updates.role = parsed.data.role;
    }

    if (parsed.data.isActive !== undefined) {
      updates.isActive = parsed.data.isActive;
    }

    try {
      const updatedUser = await prisma.$transaction(
        async (tx) => {
          const target = await tx.user.findUnique({
            where: { id: targetId },
            select: USER_PUBLIC_SELECT,
          });

          if (!target) {
            throw new HttpError(404, 'User not found.');
          }

          if (req.user.role !== 'SUPERADMIN') {
            if (target.role !== 'MEMBER') {
              throw new HttpError(
                403,
                'Only SUPERADMIN can modify ADMIN or SUPERADMIN accounts.',
              );
            }
            if (updates.role !== undefined && updates.role !== 'MEMBER') {
              throw new HttpError(
                403,
                'Only SUPERADMIN can allot ADMIN or SUPERADMIN positions.',
              );
            }
          }

          if (parsed.data.password !== undefined) {
            if (target.role === 'SUPERADMIN' && target.id !== req.user.id) {
              throw new HttpError(
                403,
                'One SUPERADMIN cannot change or reset the password of another SUPERADMIN.',
              );
            }
            const passwordResult = validatePasswordStrength(
              parsed.data.password,
              target.username,
            );
            if (!passwordResult.valid) {
              throw new HttpError(400, passwordResult.error);
            }
            updates.passwordHash = await hashPassword(parsed.data.password);
          }

          const nextRole = updates.role ?? target.role;
          const nextIsActive = updates.isActive ?? target.isActive;
          const losesActiveSuperAdmin =
            target.role === 'SUPERADMIN' &&
            target.isActive &&
            (nextRole !== 'SUPERADMIN' || !nextIsActive);

          if (losesActiveSuperAdmin) {
            const activeSuperAdminCount = await tx.user.count({
              where: { role: 'SUPERADMIN', isActive: true },
            });
            if (activeSuperAdminCount <= 1) {
              throw new HttpError(
                409,
                'Cannot deactivate or demote the final active SUPERADMIN.',
              );
            }
          }

          const losesActiveAdmin =
            target.role === 'ADMIN' &&
            target.isActive &&
            (nextRole !== 'ADMIN' || !nextIsActive);

          if (losesActiveAdmin) {
            const [activeAdminCount, activeSuperAdminCount] = await Promise.all([
              tx.user.count({ where: { role: 'ADMIN', isActive: true } }),
              tx.user.count({ where: { role: 'SUPERADMIN', isActive: true } }),
            ]);
            if (activeAdminCount <= 1 && activeSuperAdminCount === 0) {
              throw new HttpError(
                409,
                'Cannot deactivate or demote the final active ADMIN.',
              );
            }
          }

          const updated = await tx.user.update({
            where: { id: targetId },
            data: updates,
            select: USER_PUBLIC_SELECT,
          });

          const roleChanged = updated.role !== target.role;
          const statusChanged = updated.isActive !== target.isActive;
          const passwordReset = Boolean(updates.passwordHash);
          const displayNameChanged = updated.displayName !== target.displayName;

          const shouldRevokeSessions =
            updated.isActive === false || roleChanged || passwordReset;

          if (shouldRevokeSessions) {
            await tx.session.updateMany({
              where: { userId: targetId, revokedAt: null },
              data: { revokedAt: new Date() },
            });
          }

          if (roleChanged) {
            await tx.auditLog.create({
              data: {
                actorUserId: req.user.id,
                actorRole: req.user.role,
                action: 'USER_ROLE_CHANGED',
                targetUserId: updated.id,
                entityType: 'USER',
                entityId: updated.id,
                beforeState: { role: target.role, username: target.username },
                afterState: { role: updated.role, username: updated.username },
                metadata: {
                  previousRole: target.role,
                  newRole: updated.role,
                  actorRole: req.user.role,
                },
              },
            });
          }

          if (statusChanged) {
            await tx.auditLog.create({
              data: {
                actorUserId: req.user.id,
                actorRole: req.user.role,
                action: updated.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
                targetUserId: updated.id,
                entityType: 'USER',
                entityId: updated.id,
                beforeState: { isActive: target.isActive, role: target.role },
                afterState: { isActive: updated.isActive, role: updated.role },
                metadata: {
                  isActive: updated.isActive,
                  targetRole: updated.role,
                  username: updated.username,
                },
              },
            });
          }

          if (passwordReset) {
            await tx.auditLog.create({
              data: {
                actorUserId: req.user.id,
                actorRole: req.user.role,
                action: 'USER_PASSWORD_RESET',
                targetUserId: updated.id,
                entityType: 'USER',
                entityId: updated.id,
                metadata: { sessionsRevoked: true, username: updated.username },
              },
            });
          }

          if (displayNameChanged) {
            await tx.auditLog.create({
              data: {
                actorUserId: req.user.id,
                actorRole: req.user.role,
                action: 'USER_PROFILE_UPDATED',
                targetUserId: updated.id,
                entityType: 'USER',
                entityId: updated.id,
                beforeState: { displayName: target.displayName },
                afterState: { displayName: updated.displayName },
                metadata: { field: 'displayName' },
              },
            });
          }

          return updated;
        },
        { isolationLevel: 'Serializable' },
      );

      return res.status(200).json({ user: updatedUser });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      throw err;
    }
  });

  router.delete('/:id', async (req, res) => {
    const targetId = (req.params.id || '').trim();
    if (!targetId) {
      return res.status(400).json({ error: 'User ID is required.' });
    }

    try {
      const removedUser = await prisma.$transaction(
        async (tx) => {
          const target = await tx.user.findUnique({
            where: { id: targetId },
            select: USER_PUBLIC_SELECT,
          });

          if (!target) {
            throw new HttpError(404, 'User not found.');
          }

          if (target.id === req.user.id) {
            throw new HttpError(409, 'You cannot remove your own active account.');
          }

          if (req.user.role !== 'SUPERADMIN' && target.role !== 'MEMBER') {
            throw new HttpError(
              403,
              'Only SUPERADMIN can remove ADMIN or SUPERADMIN accounts.',
            );
          }

          if (target.role === 'SUPERADMIN' && target.isActive) {
            const activeSuperAdminCount = await tx.user.count({
              where: { role: 'SUPERADMIN', isActive: true },
            });
            if (activeSuperAdminCount <= 1) {
              throw new HttpError(
                409,
                'Cannot remove the final active SUPERADMIN.',
              );
            }
          }

          const updated = await tx.user.update({
            where: { id: targetId },
            data: { isActive: false },
            select: USER_PUBLIC_SELECT,
          });

          await tx.session.updateMany({
            where: { userId: targetId, revokedAt: null },
            data: { revokedAt: new Date() },
          });

          await tx.auditLog.create({
            data: {
              actorUserId: req.user.id,
              actorRole: req.user.role,
              action: 'USER_REMOVED',
              targetUserId: updated.id,
              entityType: 'USER',
              entityId: updated.id,
              beforeState: {
                username: target.username,
                role: target.role,
                isActive: target.isActive,
              },
              afterState: {
                username: updated.username,
                role: updated.role,
                isActive: false,
              },
              metadata: {
                username: target.username,
                targetRole: target.role,
                removedByUsername: req.user.username,
                removedByRole: req.user.role,
              },
            },
          });

          return updated;
        },
        { isolationLevel: 'Serializable' },
      );

      return res.status(200).json({ user: removedUser });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      throw err;
    }
  });

  return router;
}

export const adminUsersRouter = createAdminUsersRouter();
