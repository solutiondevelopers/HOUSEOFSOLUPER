import express from 'express';
import { z } from 'zod';
import { prisma as defaultPrisma } from '../db/prisma.js';
import {
  listAdminEscalations,
  MentorshipError,
  updateEscalationStatus,
} from '../mentorshipEngine.js';
import {
  requireAuth as defaultRequireAuth,
  requireRole as defaultRequireRole,
} from '../middleware/auth.js';

const updateEscalationSchema = z
  .object({
    status: z.enum([
      'Queued for Mentor Review',
      'In Review',
      'Resolved',
      'Dismissed',
      'QUEUED',
      'IN_REVIEW',
      'RESOLVED',
      'DISMISSED',
    ]),
    moderatorNote: z.string().max(500).optional(),
  })
  .strict();

export function createAdminDashboardRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
  requireRole = defaultRequireRole,
} = {}) {
  const router = express.Router();

  router.use(requireAuth, requireRole('ADMIN'));

  router.get('/dashboard', async (req, res) => {
    const now = new Date();
    const [
      totalUsers,
      activeUsers,
      adminCount,
      memberCount,
      activeSessions,
      openEscalations,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { role: 'ADMIN', isActive: true } }),
      prisma.user.count({ where: { role: 'MEMBER', isActive: true } }),
      prisma.session.count({
        where: {
          revokedAt: null,
          expiresAt: { gt: now },
        },
      }),
      prisma.escalationTicket.count({
        where: {
          status: { in: ['QUEUED', 'IN_REVIEW'] },
        },
      }),
    ]);

    return res.status(200).json({
      viewer: {
        id: req.user.id,
        username: req.user.username,
        displayName: req.user.displayName,
        role: req.user.role,
      },
      summary: {
        totalUsers,
        activeUsers,
        activeAdmins: adminCount,
        activeMembers: memberCount,
        activeSessions,
        openEscalations,
      },
    });
  });

  router.get('/escalations', async (_req, res) => {
    const escalations = await listAdminEscalations({ prisma });
    return res.status(200).json({ escalations });
  });

  router.patch('/escalations/:ticketId', async (req, res, next) => {
    try {
      const parsed = updateEscalationSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid escalation moderation payload.' });
      }

      const ticket = await updateEscalationStatus({
        prisma,
        ticketId: req.params.ticketId,
        status: parsed.data.status,
        moderatorNote: parsed.data.moderatorNote,
        actorUserId: req.user.id,
      });

      return res.status(200).json({ ticket });
    } catch (err) {
      if (err instanceof MentorshipError) {
        return res.status(err.status).json({ error: err.message });
      }
      return next(err);
    }
  });

  return router;
}

export const adminDashboardRouter = createAdminDashboardRouter();
