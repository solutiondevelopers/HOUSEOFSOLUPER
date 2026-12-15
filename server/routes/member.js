import express from 'express';
import { prisma as defaultPrisma } from '../db/prisma.js';
import { getDomainsOverview, listMemberEscalations } from '../mentorshipEngine.js';
import {
  requireAuth as defaultRequireAuth,
  requireRole as defaultRequireRole,
} from '../middleware/auth.js';

export function createMemberRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
  requireRole = defaultRequireRole,
} = {}) {
  const router = express.Router();

  router.use(requireAuth, requireRole('ADMIN', 'MEMBER'));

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

  return router;
}

export const memberRouter = createMemberRouter();
