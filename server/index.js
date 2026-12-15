import process from 'node:process';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './db/prisma.js';

if (env.isProduction && !env.databaseUrl) {
  console.error('Fatal: DATABASE_URL must be set in production.');
  process.exit(1);
}

if (env.isProduction && !env.cookieSecure) {
  console.warn(
    'Warning: COOKIE_SECURE is false while NODE_ENV=production. Only use this for local non-HTTPS testing.',
  );
}

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`House of Soluper listening on http://localhost:${env.port} (${env.nodeEnv})`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
