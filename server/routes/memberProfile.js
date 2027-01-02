import express from 'express';
import { prisma as defaultPrisma } from '../db/prisma.js';
import {
  MAX_PHOTO_BYTES,
  PROFILE_PUBLIC_SELECT,
  detectImageMimeType,
  hasProtectedProfileFields,
  memberProfilePatchSchema,
  resolveTeamSectionUpdate,
  serializePublicProfile,
} from '../lib/profileValidation.js';
import { requireAuth as defaultRequireAuth } from '../middleware/auth.js';

/**
 * Dedicated upload router mounted before global 64 KB `express.json()` so only
 * `/api/member/profile/photo` accepts raw image buffers up to 500 KB after auth.
 */
export function createMemberPhotoRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
} = {}) {
  const router = express.Router();
  const rawImageParser = express.raw({
    type: () => true,
    limit: MAX_PHOTO_BYTES,
  });

  router.post('/profile/photo', requireAuth, rawImageParser, async (req, res) => {
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ error: 'Image file payload is required.' });
    }

    const detectedMime = detectImageMimeType(req.body);
    if (!detectedMime) {
      return res.status(400).json({
        error: 'Photo must be a valid JPEG, PNG, or WebP image.',
      });
    }

    const existing = await prisma.soluperProfile.findUnique({
      where: { userId: req.user.id },
      select: { id: true },
    });

    if (!existing) {
      return res.status(404).json({
        error: 'No team profile is linked to your account yet.',
      });
    }

    const now = new Date();
    const versionedImageUrl = `/api/team/${existing.id}/photo?v=${now.getTime()}`;

    const updated = await prisma.$transaction(async (tx) => {
      const profile = await tx.soluperProfile.update({
        where: { id: existing.id },
        data: {
          photoData: req.body,
          photoMimeType: detectedMime,
          photoUpdatedAt: now,
          image: versionedImageUrl,
        },
        select: PROFILE_PUBLIC_SELECT,
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          action: 'MEMBER_PROFILE_PHOTO_UPDATED',
          targetUserId: req.user.id,
          metadata: {
            profileId: existing.id,
            mimeType: detectedMime,
            byteLength: req.body.length,
          },
        },
      });

      return profile;
    });

    return res.status(200).json({
      profile: serializePublicProfile(updated),
    });
  });

  return router;
}

export function createMemberProfileRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
} = {}) {
  const router = express.Router();

  router.use(requireAuth);

  router.get('/profile', async (req, res) => {
    const record = await prisma.soluperProfile.findUnique({
      where: { userId: req.user.id },
      select: PROFILE_PUBLIC_SELECT,
    });

    return res.status(200).json({
      profile: record ? serializePublicProfile(record) : null,
    });
  });

  router.patch('/profile', async (req, res) => {
    if (hasProtectedProfileFields(req.body)) {
      return res.status(403).json({
        error: 'Only administrators can modify role, category, status, featured, or account linking.',
      });
    }

    const parsed = memberProfilePatchSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues?.[0];
      return res.status(400).json({
        error: firstIssue?.message || 'Invalid profile update payload.',
      });
    }

    if (parsed.data.leadRole !== undefined && req.user.role !== 'SUPERADMIN') {
      return res.status(403).json({
        error: 'Only Superadmins can choose or change Lead roles.',
      });
    }

    const existing = await prisma.soluperProfile.findUnique({
      where: { userId: req.user.id },
      select: { id: true, social: true, status: true, roleGroup: true },
    });

    if (!existing) {
      return res.status(404).json({
        error: 'No team profile is linked to your account yet.',
      });
    }

    const updates = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.bio !== undefined) updates.bio = parsed.data.bio;
    if (parsed.data.location !== undefined) updates.location = parsed.data.location;
    if (parsed.data.teamSection !== undefined) {
      Object.assign(updates, resolveTeamSectionUpdate(parsed.data.teamSection));
    }
    if (parsed.data.leadRole !== undefined) {
      const effectiveStatus = updates.status ?? existing.status;
      const effectiveRoleGroup = updates.roleGroup ?? existing.roleGroup;
      if (effectiveStatus !== 'Active' || effectiveRoleGroup !== 'Lead') {
        return res.status(400).json({
          error: 'Lead role can only be selected for Lead Solupers.',
        });
      }
      updates.role = parsed.data.leadRole;
    }
    if (parsed.data.skills !== undefined) updates.skills = parsed.data.skills;
    if (parsed.data.personalAchievements !== undefined) {
      updates.personalAchievements = parsed.data.personalAchievements;
    }
    if (
      parsed.data.social !== undefined ||
      parsed.data.coreCompetencies !== undefined
    ) {
      const prevSocial =
        existing.social && typeof existing.social === 'object' && !Array.isArray(existing.social)
          ? existing.social
          : {};
      const nextSocial = {
        github:
          parsed.data.social?.github !== undefined
            ? parsed.data.social.github
            : prevSocial.github || '',
        linkedin:
          parsed.data.social?.linkedin !== undefined
            ? parsed.data.social.linkedin
            : prevSocial.linkedin || '',
        twitter:
          parsed.data.social?.twitter !== undefined
            ? parsed.data.social.twitter
            : prevSocial.twitter || '',
      };
      if (parsed.data.coreCompetencies !== undefined) {
        nextSocial.coreCompetencies = parsed.data.coreCompetencies;
      } else if (Array.isArray(prevSocial.coreCompetencies)) {
        nextSocial.coreCompetencies = prevSocial.coreCompetencies;
      }
      updates.social = nextSocial;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const profile = await tx.soluperProfile.update({
        where: { id: existing.id },
        data: updates,
        select: PROFILE_PUBLIC_SELECT,
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          action: 'MEMBER_PROFILE_UPDATED',
          targetUserId: req.user.id,
          metadata: {
            profileId: existing.id,
            fields: Object.keys(updates),
          },
        },
      });

      return profile;
    });

    return res.status(200).json({
      profile: serializePublicProfile(updated),
    });
  });

  return router;
}
