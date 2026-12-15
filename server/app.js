import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { prisma as defaultPrisma } from './db/prisma.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createLoginRateLimiters } from './middleware/rateLimit.js';
import { createAdminDashboardRouter } from './routes/adminDashboard.js';
import { createAdminUsersRouter } from './routes/adminUsers.js';
import { createAuthRouter } from './routes/auth.js';
import { createMemberRouter } from './routes/member.js';
import { createMentorshipRouter } from './routes/mentorship.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIST_DIR = path.resolve(__dirname, '..', 'dist');

function createScopedCorsMiddleware(allowedOrigins) {
  if (!Array.isArray(allowedOrigins) || allowedOrigins.length === 0) {
    return (_req, _res, next) => next();
  }

  const allowedSet = new Set(allowedOrigins);

  return (req, res, next) => {
    const requestOrigin = req.headers.origin;
    if (requestOrigin && allowedSet.has(requestOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Vary', 'Origin');

      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
    } else if (req.method === 'OPTIONS' && requestOrigin) {
      return res.status(403).json({ error: 'Origin not allowed.' });
    }

    return next();
  };
}

export function createApp({
  prisma = defaultPrisma,
  loginRateLimiters = createLoginRateLimiters(),
  corsAllowedOrigins = env.corsAllowedOrigins,
  serveClient = env.isProduction,
  distDir = DEFAULT_DIST_DIR,
  adminIdleTimeoutMs = env.adminIdleTimeoutMs,
} = {}) {
  const app = express();
  const { requireAuth, requireRole } = createAuthMiddleware(prisma, { adminIdleTimeoutMs });

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  app.use('/api', createScopedCorsMiddleware(corsAllowedOrigins));
  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser(env.sessionSecret));

  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return res.status(200).json({ ok: true, db: 'connected' });
    } catch {
      return res.status(503).json({ ok: false, db: 'unavailable' });
    }
  });

  app.use(
    '/api/auth',
    createAuthRouter({ prisma, requireAuth, loginRateLimiters, adminIdleTimeoutMs }),
  );
  app.use(
    '/api/admin/users',
    createAdminUsersRouter({ prisma, requireAuth, requireRole }),
  );
  app.use(
    '/api/admin',
    createAdminDashboardRouter({ prisma, requireAuth, requireRole }),
  );
  app.use(
    '/api/member',
    createMemberRouter({ requireAuth, requireRole, prisma }),
  );
  app.use(
    '/api/mentorship',
    createMentorshipRouter({ prisma, requireAuth }),
  );

  app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (serveClient) {
    const indexHtmlPath = path.join(distDir, 'index.html');
    if (fs.existsSync(indexHtmlPath)) {
      app.use(
        express.static(distDir, {
          index: false,
          maxAge: '1h',
        }),
      );
      app.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          return next();
        }
        return res.sendFile(indexHtmlPath);
      });
    } else {
      console.warn(
        `Production frontend bundle not found at ${indexHtmlPath}. Run "npm run build" before starting.`,
      );
    }
  }

  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON payload.' });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload too large.' });
    }
    console.error('Unhandled server error:', err?.message || 'Unexpected error');
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
