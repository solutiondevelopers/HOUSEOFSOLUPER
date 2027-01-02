import express from 'express';
import { prisma as defaultPrisma } from '../db/prisma.js';
import {
  BLOG_SECTIONS,
  createBlogPostSchema,
  makePostSlug,
  moderateBlogPostSchema,
  updateBlogPostSchema,
} from '../lib/siteContentValidation.js';
import {
  requireAuth as defaultRequireAuth,
  requireRole as defaultRequireRole,
} from '../middleware/auth.js';

const POST_SELECT = {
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
  status: true,
  authorUserId: true,
  reviewedByUserId: true,
  reviewNote: true,
  publishedAt: true,
  isDeleted: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: { id: true, username: true, displayName: true, role: true },
  },
  reviewedBy: {
    select: { id: true, username: true, displayName: true, role: true },
  },
};

/**
 * Public read endpoints for published Member/Club blogs and starting public page content.
 */
export function createPublicPostsRouter({ prisma = defaultPrisma } = {}) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const rawSection =
      typeof req.query.section === 'string' ? req.query.section.trim().toLowerCase() : '';

    if (rawSection && !BLOG_SECTIONS.includes(rawSection)) {
      return res.status(400).json({ error: 'Invalid post section filter.' });
    }

    const posts = await prisma.blogPost.findMany({
      where: {
        status: 'PUBLISHED',
        isDeleted: false,
        ...(rawSection ? { targetSection: rawSection } : {}),
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      select: POST_SELECT,
    });

    return res.status(200).json({ posts });
  });

  router.get('/:slug', async (req, res) => {
    const slug = (req.params.slug || '').trim();
    if (!slug) {
      return res.status(400).json({ error: 'Post slug is required.' });
    }

    const post = await prisma.blogPost.findUnique({
      where: { slug },
      select: POST_SELECT,
    });

    if (!post || post.isDeleted || post.status !== 'PUBLISHED') {
      return res.status(404).json({ error: 'Published post not found.' });
    }

    return res.status(200).json({ post });
  });

  return router;
}

/**
 * Member/Admin/Superadmin authoring routes for drafting public blogs,
 * sharing content for starting public pages, and soft-deleting own drafts.
 */
export function createMemberPostsRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
  requireRole = defaultRequireRole,
} = {}) {
  const router = express.Router();

  router.use(requireAuth, requireRole('SUPERADMIN', 'ADMIN', 'MEMBER'));

  router.get('/', async (req, res) => {
    const posts = await prisma.blogPost.findMany({
      where: {
        authorUserId: req.user.id,
        isDeleted: false,
      },
      orderBy: { updatedAt: 'desc' },
      select: POST_SELECT,
    });

    return res.status(200).json({ posts });
  });

  router.post('/', async (req, res) => {
    const parsed = createBlogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues?.[0]?.message || 'Invalid post payload.',
      });
    }

    const isPrivileged = req.user.role === 'ADMIN' || req.user.role === 'SUPERADMIN';
    const slug = makePostSlug(parsed.data.title);
    const now = new Date();

    const created = await prisma.$transaction(async (tx) => {
      const post = await tx.blogPost.create({
        data: {
          title: parsed.data.title,
          slug,
          targetSection: parsed.data.targetSection,
          summary: parsed.data.summary,
          content: parsed.data.content,
          coverImageUrl: parsed.data.coverImageUrl ?? null,
          sourceName: parsed.data.sourceName ?? null,
          sourceUrl: parsed.data.sourceUrl ?? null,
          tags: parsed.data.tags || [],
          status: parsed.data.status,
          authorUserId: req.user.id,
          publishedAt: parsed.data.status === 'PUBLISHED' ? now : null,
          reviewedByUserId:
            parsed.data.status === 'PUBLISHED' && isPrivileged ? req.user.id : null,
        },
        select: POST_SELECT,
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          actorRole: req.user.role,
          action: 'BLOG_POST_CREATED',
          entityType: 'BLOG_POST',
          entityId: post.id,
          afterState: {
            title: post.title,
            targetSection: post.targetSection,
            status: post.status,
          },
          metadata: {
            slug: post.slug,
            status: post.status,
            targetSection: post.targetSection,
          },
        },
      });

      return post;
    });

    return res.status(201).json({ post: created });
  });

  router.patch('/:id', async (req, res) => {
    const postId = (req.params.id || '').trim();
    const parsed = updateBlogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues?.[0]?.message || 'Invalid post update payload.',
      });
    }

    const existing = await prisma.blogPost.findUnique({
      where: { id: postId },
      select: POST_SELECT,
    });

    if (!existing || existing.isDeleted) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const isPrivileged = req.user.role === 'ADMIN' || req.user.role === 'SUPERADMIN';
    if (existing.authorUserId !== req.user.id && !isPrivileged) {
      return res.status(403).json({ error: 'You can only edit your own blog drafts.' });
    }

    const updates = {};
    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.targetSection !== undefined) updates.targetSection = parsed.data.targetSection;
    if (parsed.data.summary !== undefined) updates.summary = parsed.data.summary;
    if (parsed.data.content !== undefined) updates.content = parsed.data.content;
    if (parsed.data.coverImageUrl !== undefined) updates.coverImageUrl = parsed.data.coverImageUrl;
    if (parsed.data.sourceName !== undefined) updates.sourceName = parsed.data.sourceName;
    if (parsed.data.sourceUrl !== undefined) updates.sourceUrl = parsed.data.sourceUrl;
    if (parsed.data.tags !== undefined) updates.tags = parsed.data.tags;
    if (parsed.data.status !== undefined) {
      updates.status = parsed.data.status;
      if (parsed.data.status === 'PUBLISHED' && !existing.publishedAt) {
        updates.publishedAt = new Date();
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const post = await tx.blogPost.update({
        where: { id: postId },
        data: updates,
        select: POST_SELECT,
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          actorRole: req.user.role,
          action: 'BLOG_POST_UPDATED',
          targetUserId: existing.authorUserId,
          entityType: 'BLOG_POST',
          entityId: post.id,
          beforeState: {
            title: existing.title,
            targetSection: existing.targetSection,
            status: existing.status,
          },
          afterState: {
            title: post.title,
            targetSection: post.targetSection,
            status: post.status,
          },
          metadata: { fields: Object.keys(updates) },
        },
      });

      return post;
    });

    return res.status(200).json({ post: updated });
  });

  router.delete('/:id', async (req, res) => {
    const postId = (req.params.id || '').trim();
    const existing = await prisma.blogPost.findUnique({
      where: { id: postId },
      select: POST_SELECT,
    });

    if (!existing || existing.isDeleted) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const isPrivileged = req.user.role === 'ADMIN' || req.user.role === 'SUPERADMIN';
    if (existing.authorUserId !== req.user.id && !isPrivileged) {
      return res.status(403).json({ error: 'You can only delete your own blog drafts.' });
    }

    const now = new Date();
    const deleted = await prisma.$transaction(async (tx) => {
      const post = await tx.blogPost.update({
        where: { id: postId },
        data: {
          isDeleted: true,
          deletedAt: now,
          deletedByUserId: req.user.id,
        },
        select: POST_SELECT,
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          actorRole: req.user.role,
          action: 'BLOG_POST_DELETED',
          targetUserId: existing.authorUserId,
          entityType: 'BLOG_POST',
          entityId: post.id,
          beforeState: {
            title: existing.title,
            targetSection: existing.targetSection,
            status: existing.status,
          },
          afterState: {
            isDeleted: true,
            deletedByUserId: req.user.id,
          },
          metadata: {
            title: existing.title,
            deletedByUsername: req.user.username,
            deletedByRole: req.user.role,
          },
        },
      });

      return post;
    });

    return res.status(200).json({ post: deleted });
  });

  return router;
}

/**
 * Moderation queue for ADMIN & SUPERADMIN to inspect, publish/reject,
 * or soft-delete member shared blogs & starting-page submissions.
 */
export function createAdminPostsRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
  requireRole = defaultRequireRole,
} = {}) {
  const router = express.Router();

  router.use(requireAuth, requireRole('ADMIN', 'SUPERADMIN'));

  router.get('/', async (_req, res) => {
    const posts = await prisma.blogPost.findMany({
      where: { isDeleted: false },
      orderBy: { updatedAt: 'desc' },
      select: POST_SELECT,
    });

    return res.status(200).json({ posts });
  });

  router.patch('/:id/moderate', async (req, res) => {
    const postId = (req.params.id || '').trim();
    const parsed = moderateBlogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues?.[0]?.message || 'Invalid moderation payload.',
      });
    }

    const existing = await prisma.blogPost.findUnique({
      where: { id: postId },
      select: POST_SELECT,
    });

    if (!existing || existing.isDeleted) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const post = await tx.blogPost.update({
        where: { id: postId },
        data: {
          status: parsed.data.status,
          reviewNote: parsed.data.reviewNote ?? existing.reviewNote,
          reviewedByUserId: req.user.id,
          publishedAt:
            parsed.data.status === 'PUBLISHED'
              ? existing.publishedAt || now
              : null,
        },
        select: POST_SELECT,
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          actorRole: req.user.role,
          action: 'BLOG_POST_MODERATED',
          targetUserId: existing.authorUserId,
          entityType: 'BLOG_POST',
          entityId: post.id,
          beforeState: { status: existing.status, reviewNote: existing.reviewNote },
          afterState: { status: post.status, reviewNote: post.reviewNote },
          metadata: {
            title: post.title,
            targetSection: post.targetSection,
            status: post.status,
          },
        },
      });

      return post;
    });

    return res.status(200).json({ post: updated });
  });

  router.delete('/:id', async (req, res) => {
    const postId = (req.params.id || '').trim();
    const existing = await prisma.blogPost.findUnique({
      where: { id: postId },
      select: POST_SELECT,
    });

    if (!existing || existing.isDeleted) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const now = new Date();
    const deleted = await prisma.$transaction(async (tx) => {
      const post = await tx.blogPost.update({
        where: { id: postId },
        data: {
          isDeleted: true,
          deletedAt: now,
          deletedByUserId: req.user.id,
        },
        select: POST_SELECT,
      });

      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          actorRole: req.user.role,
          action: 'BLOG_POST_DELETED',
          targetUserId: existing.authorUserId,
          entityType: 'BLOG_POST',
          entityId: post.id,
          beforeState: {
            title: existing.title,
            status: existing.status,
          },
          afterState: { isDeleted: true },
          metadata: {
            title: existing.title,
            deletedByUsername: req.user.username,
            deletedByRole: req.user.role,
          },
        },
      });

      return post;
    });

    return res.status(200).json({ post: deleted });
  });

  return router;
}
