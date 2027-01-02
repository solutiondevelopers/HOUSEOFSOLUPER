import express from 'express';
import { prisma as defaultPrisma } from '../db/prisma.js';
import {
  MAX_SITE_MEDIA_BYTES,
  SITE_SECTION_KEYS,
  SITE_SECTION_META,
  validateMediaUpload,
  validateSectionUpdate,
} from '../lib/siteContentValidation.js';
import {
  requireAuth as defaultRequireAuth,
  requireRole as defaultRequireRole,
} from '../middleware/auth.js';

/**
 * Raw image upload router mounted before global `express.json()` so authenticated
 * users (SUPERADMIN, ADMIN, MEMBER) can upload photos up to 1 MB for website sections or blogs.
 */
export function createSiteMediaUploadRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
  requireRole = defaultRequireRole,
} = {}) {
  const router = express.Router();
  const rawParser = express.raw({
    type: () => true,
    limit: MAX_SITE_MEDIA_BYTES,
  });

  router.post(
    '/media',
    requireAuth,
    requireRole('SUPERADMIN', 'ADMIN', 'MEMBER'),
    rawParser,
    async (req, res) => {
      const check = validateMediaUpload(req.body, req.headers['x-file-name']);
      if (!check.valid) {
        return res.status(400).json({ error: check.error });
      }

      const created = await prisma.$transaction(async (tx) => {
        const media = await tx.siteMedia.create({
          data: {
            filename: check.filename,
            mimeType: check.mimeType,
            data: req.body,
            uploadedByUserId: req.user.id,
          },
          select: {
            id: true,
            filename: true,
            mimeType: true,
            createdAt: true,
          },
        });

        await tx.auditLog.create({
          data: {
            actorUserId: req.user.id,
            actorRole: req.user.role,
            action: 'SITE_MEDIA_UPLOADED',
            entityType: 'SITE_MEDIA',
            entityId: media.id,
            afterState: {
              filename: media.filename,
              mimeType: media.mimeType,
              byteLength: req.body.length,
            },
            metadata: {
              filename: media.filename,
              mimeType: media.mimeType,
            },
          },
        });

        return media;
      });

      return res.status(201).json({
        media: {
          ...created,
          url: `/api/site/media/${created.id}`,
        },
      });
    },
  );

  return router;
}

/**
 * Public read endpoints for dynamic Home/Portfolio sections and uploaded site media.
 */
export function createPublicSiteRouter({ prisma = defaultPrisma } = {}) {
  const router = express.Router();

  router.get('/content', async (_req, res) => {
    const rows = await prisma.siteContentSection.findMany({
      where: { isDeleted: false },
      select: {
        sectionKey: true,
        title: true,
        data: true,
        updatedAt: true,
      },
    });

    const sections = {};
    for (const row of rows) {
      if (row?.data && row.data.__useDefault === true) {
        continue;
      }
      sections[row.sectionKey] = {
        sectionKey: row.sectionKey,
        title: row.title,
        data: row.data,
        updatedAt: row.updatedAt,
      };
    }

    return res.status(200).json({ sections });
  });

  router.get('/media/:id', async (req, res) => {
    const mediaId = (req.params.id || '').trim();
    if (!mediaId) {
      return res.status(400).json({ error: 'Media ID is required.' });
    }

    const media = await prisma.siteMedia.findUnique({
      where: { id: mediaId },
      select: {
        id: true,
        mimeType: true,
        data: true,
        isDeleted: true,
      },
    });

    if (!media || media.isDeleted || !media.data) {
      return res.status(404).json({ error: 'Media asset not found.' });
    }

    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).send(Buffer.from(media.data));
  });

  return router;
}

/**
 * Protected CMS endpoints for ADMIN & SUPERADMIN to inspect and update
 * Solupers Portfolio public sections and photos, recording full revision history.
 */
export function createAdminSiteContentRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
  requireRole = defaultRequireRole,
} = {}) {
  const router = express.Router();

  router.use(requireAuth, requireRole('ADMIN', 'SUPERADMIN'));

  router.get('/', async (_req, res) => {
    const [rows, revisions, mediaList] = await Promise.all([
      prisma.siteContentSection.findMany({
        orderBy: { updatedAt: 'desc' },
        include: {
          updatedBy: {
            select: { id: true, username: true, displayName: true, role: true },
          },
        },
      }),
      prisma.siteContentRevision.findMany({
        take: 40,
        orderBy: { createdAt: 'desc' },
        include: {
          editor: {
            select: { id: true, username: true, displayName: true, role: true },
          },
          revertedBy: {
            select: { id: true, username: true, displayName: true, role: true },
          },
        },
      }),
      prisma.siteMedia.findMany({
        where: { isDeleted: false },
        take: 30,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          filename: true,
          mimeType: true,
          createdAt: true,
          uploadedBy: {
            select: { id: true, username: true, displayName: true },
          },
        },
      }),
    ]);

    return res.status(200).json({
      sectionKeys: SITE_SECTION_KEYS,
      sectionMeta: SITE_SECTION_META,
      sections: rows.filter((r) => !r.isDeleted),
      revisions,
      media: mediaList.map((m) => ({
        ...m,
        url: `/api/site/media/${m.id}`,
      })),
    });
  });

  router.put('/:sectionKey', async (req, res) => {
    const sectionKey = (req.params.sectionKey || '').trim();
    if (
      (sectionKey === 'legacyEras' ||
        sectionKey === 'legacyJourney' ||
        sectionKey === 'projects' ||
        sectionKey === 'collaborations') &&
      req.user.role !== 'SUPERADMIN'
    ) {
      return res.status(403).json({
        error: 'Only Superadmins can modify this section.',
      });
    }
    const checked = validateSectionUpdate(sectionKey, req.body);
    if (!checked.valid) {
      return res.status(400).json({ error: checked.error });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.siteContentSection.findUnique({
        where: { sectionKey },
      });

      const previousData =
        existing && !existing.isDeleted && existing.data && !existing.data.__useDefault
          ? existing.data
          : checked.baselineData || { __useDefault: true };

      const saved = await tx.siteContentSection.upsert({
        where: { sectionKey },
        create: {
          sectionKey,
          title: checked.title,
          data: checked.data,
          isDeleted: false,
          updatedByUserId: req.user.id,
        },
        update: {
          title: checked.title,
          data: checked.data,
          isDeleted: false,
          deletedAt: null,
          deletedByUserId: null,
          updatedByUserId: req.user.id,
        },
      });

      const revision = await tx.siteContentRevision.create({
        data: {
          sectionKey,
          editorUserId: req.user.id,
          editorRole: req.user.role,
          summary: checked.summary,
          previousData,
          newData: checked.data,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          actorRole: req.user.role,
          action: 'SITE_CONTENT_UPDATED',
          entityType: 'SITE_SECTION',
          entityId: sectionKey,
          beforeState: previousData,
          afterState: checked.data,
          metadata: {
            sectionKey,
            revisionId: revision.id,
            summary: checked.summary,
            editorRole: req.user.role,
          },
        },
      });

      return { section: saved, revision };
    });

    return res.status(200).json(result);
  });

  router.delete('/:sectionKey', async (req, res) => {
    const sectionKey = (req.params.sectionKey || '').trim();
    if (
      (sectionKey === 'legacyEras' ||
        sectionKey === 'legacyJourney' ||
        sectionKey === 'projects' ||
        sectionKey === 'collaborations') &&
      req.user.role !== 'SUPERADMIN'
    ) {
      return res.status(403).json({
        error: 'Only Superadmins can modify this section.',
      });
    }
    if (!SITE_SECTION_KEYS.includes(sectionKey)) {
      return res.status(400).json({ error: `Unknown section "${sectionKey}".` });
    }

    const existing = await prisma.siteContentSection.findUnique({
      where: { sectionKey },
    });

    if (!existing || existing.isDeleted) {
      return res.status(404).json({ error: 'No custom content section to delete.' });
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const softDeleted = await tx.siteContentSection.update({
        where: { sectionKey },
        data: {
          isDeleted: true,
          deletedAt: now,
          deletedByUserId: req.user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          actorRole: req.user.role,
          action: 'SITE_CONTENT_DELETED',
          entityType: 'SITE_SECTION',
          entityId: sectionKey,
          beforeState: existing.data,
          afterState: { isDeleted: true },
          metadata: {
            sectionKey,
            deletedByUsername: req.user.username,
            deletedByRole: req.user.role,
          },
        },
      });

      return softDeleted;
    });

    return res.status(200).json({ section: updated });
  });

  return router;
}
