import 'dotenv/config';
import process from 'node:process';
import { PrismaClient } from '@prisma/client';

const databaseUrl = (process.env.DATABASE_URL || '').trim();

function fail(message) {
  console.error(`Database preflight failed: ${message}`);
  process.exitCode = 1;
}

if (!databaseUrl || /postgresql:\/\/USER:PASSWORD@/i.test(databaseUrl)) {
  fail('DATABASE_URL is missing or still contains the example placeholder. Update .env without committing it.');
} else {
  const prisma = new PrismaClient();

  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('Database preflight passed: PostgreSQL is reachable and the configured credentials work.');
  } catch (error) {
    const code = error?.code || error?.errorCode;
    if (code === 'P1000') {
      fail('PostgreSQL rejected the configured credentials. Reset or verify the database role password, then update DATABASE_URL.');
    } else if (code === 'P1001') {
      fail('PostgreSQL is not reachable. Start the PostgreSQL Windows service and confirm the host and port in DATABASE_URL.');
    } else if (code === 'P1017') {
      fail('PostgreSQL closed the connection unexpectedly. Check that the service is running and retry.');
    } else {
      fail('The connection could not be verified. Check the PostgreSQL service, DATABASE_URL, and server logs.');
    }
  } finally {
    await prisma.$disconnect();
  }
}
