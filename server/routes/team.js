import express from 'express';
import { prisma as defaultPrisma } from '../db/prisma.js';
import {
  PROFILE_PUBLIC_SELECT,
  parseProfileIdParam,
  serializePublicProfile,
} from '../lib/profileValidation.js';

export function createTeamRouter({ prisma = defaultPrisma } = {}) {
  const router = express.Router();

  router.get('/', async (_req, res) => {
    const records = await prisma.soluperProfile.findMany({
      orderBy: { orderIndex: 'asc' },
      select: PROFILE_PUBLIC_SELECT,
    });
    return res.status(200).json({
      profiles: records.map(serializePublicProfile),
    });
  });

  router.get('/:id/photo', async (req, res) => {
    const profileId = parseProfileIdParam(req.params.id);
    if (!profileId) {
      return res.status(400).json({ error: 'Invalid profile ID.' });
    }

    const record = await prisma.soluperProfile.findUnique({
      where: { id: profileId },
      select: {
        id: true,
        photoData: true,
        photoMimeType: true,
        photoUpdatedAt: true,
      },
    });

    if (!record || !record.photoData || !record.photoMimeType) {
      return res.status(404).json({ error: 'Uploaded profile photo not found.' });
    }

    res.setHeader('Content-Type', record.photoMimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).send(Buffer.from(record.photoData));
  });

  router.get('/:id', async (req, res) => {
    const profileId = parseProfileIdParam(req.params.id);
    if (!profileId) {
      return res.status(400).json({ error: 'Invalid profile ID.' });
    }

    const record = await prisma.soluperProfile.findUnique({
      where: { id: profileId },
      select: { ...PROFILE_PUBLIC_SELECT, userId: true },
    });

    if (!record) {
      return res.status(404).json({ error: 'Team profile not found.' });
    }

    const blogs =
      record.userId && prisma.blogPost?.findMany
        ? await prisma.blogPost.findMany({
            where: {
              authorUserId: record.userId,
              status: 'PUBLISHED',
              isDeleted: false,
            },
            orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
            select: {
              id: true,
              title: true,
              slug: true,
              targetSection: true,
              summary: true,
              content: true,
              coverImageUrl: true,
              sourceName: true,
              sourceUrl: true,
              tags: true,
              publishedAt: true,
              author: {
                select: { id: true, username: true, displayName: true, role: true },
              },
            },
          })
        : [];

    return res.status(200).json({
      profile: {
        ...serializePublicProfile(record),
        blogs,
      },
    });
  });

  return router;
}
