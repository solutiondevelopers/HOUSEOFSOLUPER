import express from 'express';
import process from 'node:process';
import { z } from 'zod';
import { prisma as defaultPrisma } from './db/prisma.js';
import {
  clearSessionHistory,
  clearUserSessions,
  escalateDoubt,
  getDomainsOverview,
  getSessionHistory,
  getUserActiveSession,
  handleMentorshipChat,
  MentorshipError,
} from './mentorshipEngine.js';
import { requireAuth as defaultRequireAuth } from './middleware/auth.js';

const SESSION_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

const chatSchema = z
  .object({
    sessionId: z.string().regex(SESSION_ID_REGEX).optional(),
    domain: z.string().trim().min(1).max(64).optional(),
    message: z.string().trim().min(1, 'Message cannot be empty.').max(4000),
  })
  .strict();

const escalateSchema = z
  .object({
    sessionId: z.string().regex(SESSION_ID_REGEX).optional(),
    domain: z.string().trim().min(1).max(64).optional(),
    doubt: z.string().trim().min(1, 'Doubt description cannot be empty.').max(4000),
  })
  .strict();

/**
 * Create Express router for `/api/mentorship/*`.
 * Public metadata (`/health`, `/domains`) remains public; all session, chat,
 * and escalation routes require server-verified authentication and derive user identity
 * strictly from `req.user`.
 */
export function createMentorshipRouter({
  prisma = defaultPrisma,
  requireAuth = defaultRequireAuth,
} = {}) {
  const router = express.Router();

  // Public read-only health and domain catalog endpoints
  router.get('/health', (_req, res) => {
    return res.status(200).json({
      status: 'ok',
      service: 'soluper-mentorship-api',
      llmEnabled: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    });
  });

  router.get('/domains', (_req, res) => {
    return res.status(200).json(getDomainsOverview());
  });

  // Server-bound active session endpoints (no browser-generated identity required)
  router.get('/session', requireAuth, async (req, res, next) => {
    try {
      const session = await getUserActiveSession(req.user.id, { prisma });
      return res.status(200).json(session);
    } catch (err) {
      if (err instanceof MentorshipError) {
        return res.status(err.status).json({ error: err.message });
      }
      return next(err);
    }
  });

  router.delete('/session', requireAuth, async (req, res, next) => {
    try {
      const result = await clearUserSessions(req.user.id, { prisma });
      return res.status(200).json(result);
    } catch (err) {
      if (err instanceof MentorshipError) {
        return res.status(err.status).json({ error: err.message });
      }
      return next(err);
    }
  });

  // Session-by-id endpoints preserved with strict req.user.id ownership check
  router.get('/sessions/:sessionId', requireAuth, async (req, res, next) => {
    try {
      const sessionId = req.params.sessionId;
      if (!SESSION_ID_REGEX.test(sessionId || '')) {
        return res.status(400).json({ error: 'Invalid mentorship session identifier.' });
      }
      const session = await getSessionHistory(sessionId, req.user.id, { prisma });
      return res.status(200).json(session);
    } catch (err) {
      if (err instanceof MentorshipError) {
        return res.status(err.status).json({ error: err.message });
      }
      return next(err);
    }
  });

  router.delete('/sessions/:sessionId', requireAuth, async (req, res, next) => {
    try {
      const sessionId = req.params.sessionId;
      if (!SESSION_ID_REGEX.test(sessionId || '')) {
        return res.status(400).json({ error: 'Invalid mentorship session identifier.' });
      }
      const result = await clearSessionHistory(sessionId, req.user.id, { prisma });
      return res.status(200).json(result);
    } catch (err) {
      if (err instanceof MentorshipError) {
        return res.status(err.status).json({ error: err.message });
      }
      return next(err);
    }
  });

  router.post('/chat', requireAuth, async (req, res, next) => {
    try {
      const parsed = chatSchema.safeParse(req.body);
      if (!parsed.success) {
        const message =
          parsed.error.issues?.[0]?.message || 'Invalid mentorship chat payload.';
        return res.status(400).json({ error: message });
      }

      const result = await handleMentorshipChat({
        prisma,
        sessionId: parsed.data.sessionId,
        domain: parsed.data.domain || 'All',
        message: parsed.data.message,
        ownerUserId: req.user.id,
      });

      return res.status(200).json(result);
    } catch (err) {
      if (err instanceof MentorshipError) {
        return res.status(err.status).json({ error: err.message });
      }
      return next(err);
    }
  });

  router.post('/escalate', requireAuth, async (req, res, next) => {
    try {
      const parsed = escalateSchema.safeParse(req.body);
      if (!parsed.success) {
        const message =
          parsed.error.issues?.[0]?.message || 'Invalid escalation payload.';
        return res.status(400).json({ error: message });
      }

      const ticket = await escalateDoubt({
        prisma,
        sessionId: parsed.data.sessionId,
        domain: parsed.data.domain || 'Full Stack',
        doubt: parsed.data.doubt,
        ownerUserId: req.user.id,
      });

      return res.status(201).json({ ticket });
    } catch (err) {
      if (err instanceof MentorshipError) {
        return res.status(err.status).json({ error: err.message });
      }
      return next(err);
    }
  });

  return router;
}

export const mentorshipRouter = createMentorshipRouter();
