import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from '../app.js';
import { withConnectionTimeouts } from '../config/env.js';
import { hashPassword } from '../lib/password.js';
import { getSessionCookieOptions } from '../lib/session.js';
import { validatePasswordStrength, validateUsername } from '../lib/validation.js';
import { createLoginRateLimiters } from '../middleware/rateLimit.js';

/**
 * In-memory Prisma test double covering User, Session, AuditLog,
 * MentorshipSession, and EscalationTicket queries & transactions.
 */
function createMockPrisma() {
  const users = [];
  const sessions = [];
  const auditLogs = [];
  const mentorshipSessions = [];
  const escalationTickets = [];

  function pick(obj, select) {
    if (!obj) return null;
    if (!select) return { ...obj };
    const out = {};
    for (const [key, val] of Object.entries(select)) {
      if (val) out[key] = obj[key];
    }
    return out;
  }

  function matchesWhere(row, where = {}) {
    for (const [key, cond] of Object.entries(where)) {
      if (cond === undefined) continue;
      if (cond !== null && typeof cond === 'object' && !(cond instanceof Date)) {
        if ('gt' in cond && !(row[key] > cond.gt)) return false;
        if ('in' in cond && !cond.in.includes(row[key])) return false;
      } else if (row[key] !== cond) {
        return false;
      }
    }
    return true;
  }

  const client = {
    _state: { users, sessions, auditLogs, mentorshipSessions, escalationTickets },

    async $queryRaw() {
      return [{ '?column?': 1 }];
    },

    async $transaction(arg) {
      if (Array.isArray(arg)) {
        const results = [];
        for (const op of arg) {
          results.push(await op);
        }
        return results;
      }
      return arg(client);
    },

    user: {
      async findUnique({ where, select }) {
        const found = users.find((u) =>
          where.id ? u.id === where.id : u.username === where.username,
        );
        return pick(found, select);
      },

      async findFirst({ where, select }) {
        const found = users.find((u) => matchesWhere(u, where));
        return pick(found, select);
      },

      async findMany({ orderBy, select } = {}) {
        const list = [...users];
        if (orderBy?.createdAt === 'desc') {
          list.sort((a, b) => b.createdAt - a.createdAt);
        }
        return list.map((u) => pick(u, select));
      },

      async count({ where } = {}) {
        return users.filter((u) => matchesWhere(u, where)).length;
      },

      async create({ data, select }) {
        if (users.some((u) => u.username === data.username)) {
          const err = new Error('Unique constraint failed on username');
          err.code = 'P2002';
          throw err;
        }
        const now = new Date();
        const created = {
          id: crypto.randomUUID(),
          username: data.username,
          displayName: data.displayName,
          passwordHash: data.passwordHash,
          role: data.role ?? 'MEMBER',
          isActive: data.isActive ?? true,
          createdAt: now,
          updatedAt: now,
          lastLoginAt: data.lastLoginAt ?? null,
        };
        users.push(created);
        return pick(created, select);
      },

      async update({ where, data, select }) {
        const found = users.find((u) => u.id === where.id);
        if (!found) {
          throw new Error('User not found');
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return pick(found, select);
      },
    },

    session: {
      async findUnique({ where, include, select }) {
        const found = sessions.find((s) =>
          where.id ? s.id === where.id : s.tokenHash === where.tokenHash,
        );
        if (!found) return null;
        const copy = select ? pick(found, select) : { ...found };
        if (include?.user) {
          const owner = users.find((u) => u.id === found.userId) || null;
          copy.user = pick(owner, include.user.select);
        }
        return copy;
      },

      async count({ where } = {}) {
        return sessions.filter((s) => matchesWhere(s, where)).length;
      },

      async create({ data }) {
        const now = new Date();
        const created = {
          id: crypto.randomUUID(),
          tokenHash: data.tokenHash,
          userId: data.userId,
          expiresAt: data.expiresAt,
          createdAt: now,
          lastSeenAt: data.lastSeenAt ?? now,
          revokedAt: null,
        };
        sessions.push(created);
        return { ...created };
      },

      async update({ where, data }) {
        const found = sessions.find((s) => s.id === where.id);
        if (!found) throw new Error('Session not found');
        Object.assign(found, data);
        return { ...found };
      },

      async updateMany({ where, data }) {
        let count = 0;
        for (const s of sessions) {
          if (matchesWhere(s, where)) {
            Object.assign(s, data);
            count += 1;
          }
        }
        return { count };
      },
    },

    auditLog: {
      async create({ data }) {
        const entry = {
          id: crypto.randomUUID(),
          actorUserId: data.actorUserId ?? null,
          actorRole: data.actorRole ?? null,
          action: data.action,
          targetUserId: data.targetUserId ?? null,
          entityType: data.entityType ?? null,
          entityId: data.entityId ?? null,
          metadata: data.metadata ?? null,
          createdAt: new Date(),
        };
        auditLogs.push(entry);
        return { ...entry };
      },

      async findMany({ orderBy, take, select } = {}) {
        let list = [...auditLogs];
        if (orderBy?.createdAt === 'desc') {
          list.sort((a, b) => b.createdAt - a.createdAt);
        }
        if (typeof take === 'number') {
          list = list.slice(0, take);
        }
        return list.map((entry) => pick(entry, select));
      },
    },

    mentorshipSession: {
      async findUnique({ where, select }) {
        const found = mentorshipSessions.find((s) => s.id === where.id);
        return pick(found, select);
      },

      async findFirst({ where, orderBy, select } = {}) {
        let list = mentorshipSessions.filter((s) => matchesWhere(s, where));
        if (orderBy?.updatedAt === 'desc') {
          list = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
        }
        return pick(list[0], select);
      },

      async create({ data, select }) {
        const now = new Date();
        const created = {
          id: crypto.randomUUID(),
          userId: data.userId,
          domain: data.domain ?? 'All',
          messages: data.messages ?? [],
          createdAt: now,
          updatedAt: now,
        };
        mentorshipSessions.push(created);
        return pick(created, select);
      },

      async update({ where, data, select }) {
        const found = mentorshipSessions.find((s) => s.id === where.id);
        if (!found) throw new Error('MentorshipSession not found');
        Object.assign(found, data, { updatedAt: new Date() });
        return pick(found, select);
      },

      async delete({ where }) {
        const idx = mentorshipSessions.findIndex((s) => s.id === where.id);
        if (idx === -1) throw new Error('MentorshipSession not found');
        const [removed] = mentorshipSessions.splice(idx, 1);
        return { ...removed };
      },

      async deleteMany({ where }) {
        let count = 0;
        for (let i = mentorshipSessions.length - 1; i >= 0; i -= 1) {
          if (matchesWhere(mentorshipSessions[i], where)) {
            mentorshipSessions.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      },
    },

    escalationTicket: {
      async findUnique({ where, select }) {
        const found = escalationTickets.find((t) =>
          where.id ? t.id === where.id : t.ticketCode === where.ticketCode,
        );
        return pick(found, select);
      },

      async findMany({ where, orderBy, include, select } = {}) {
        let list = escalationTickets.filter((t) => matchesWhere(t, where));
        if (orderBy?.createdAt === 'desc') {
          list = [...list].sort((a, b) => b.createdAt - a.createdAt);
        }
        return list.map((t) => {
          const item = select ? pick(t, select) : { ...t };
          if (include?.member) {
            const m = users.find((u) => u.id === t.memberUserId) || null;
            item.member = pick(m, include.member.select);
          }
          if (include?.moderatedBy) {
            const mod = t.moderatedByUserId
              ? users.find((u) => u.id === t.moderatedByUserId) || null
              : null;
            item.moderatedBy = pick(mod, include.moderatedBy.select);
          }
          return item;
        });
      },

      async count({ where } = {}) {
        return escalationTickets.filter((t) => matchesWhere(t, where)).length;
      },

      async create({ data, include }) {
        const now = new Date();
        const created = {
          id: crypto.randomUUID(),
          ticketCode: data.ticketCode,
          memberUserId: data.memberUserId,
          sessionId: data.sessionId ?? null,
          domain: data.domain,
          assignedLead: data.assignedLead,
          assignedRole: data.assignedRole,
          doubt: data.doubt,
          status: data.status ?? 'QUEUED',
          moderatorNote: data.moderatorNote ?? null,
          moderatedByUserId: data.moderatedByUserId ?? null,
          createdAt: now,
          updatedAt: now,
        };
        escalationTickets.push(created);
        const item = { ...created };
        if (include?.member) {
          const m = users.find((u) => u.id === created.memberUserId) || null;
          item.member = pick(m, include.member.select);
        }
        return item;
      },

      async update({ where, data, include }) {
        const found = escalationTickets.find((t) => t.id === where.id);
        if (!found) throw new Error('EscalationTicket not found');
        Object.assign(found, data, { updatedAt: new Date() });
        const item = { ...found };
        if (include?.member) {
          const m = users.find((u) => u.id === found.memberUserId) || null;
          item.member = pick(m, include.member.select);
        }
        if (include?.moderatedBy) {
          const mod = found.moderatedByUserId
            ? users.find((u) => u.id === found.moderatedByUserId) || null
            : null;
          item.moderatedBy = pick(mod, include.moderatedBy.select);
        }
        return item;
      },
    },
  };

  return client;
}

function extractCookiePair(res) {
  const rawSetCookie = res.headers.get('set-cookie');
  assert.ok(rawSetCookie, 'Expected Set-Cookie header');
  const [cookiePair] = rawSetCookie.split(';');
  return { rawSetCookie, cookiePair };
}

async function loginAs(baseUrl, username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const body = await res.json();
  return { res, body };
}

let prisma;
let server;
let baseUrl;

const SUPER_PASS = 'Super!StrongPass99';
const ADMIN_PASS = 'Admin!StrongPass99';
const MEMBER_PASS = 'Member!StrongPass99';

before(async () => {
  prisma = createMockPrisma();

  await prisma.user.create({
    data: {
      username: 'root_superadmin',
      displayName: 'Root Superadmin',
      passwordHash: await hashPassword(SUPER_PASS),
      role: 'SUPERADMIN',
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      username: 'root_admin',
      displayName: 'Root Admin',
      passwordHash: await hashPassword(ADMIN_PASS),
      role: 'ADMIN',
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      username: 'jane_member',
      displayName: 'Jane Member',
      passwordHash: await hashPassword(MEMBER_PASS),
      role: 'MEMBER',
      isActive: true,
    },
  });

  const app = createApp({
    prisma,
    loginRateLimiters: createLoginRateLimiters({ ipMax: 200, usernameMax: 100 }),
  });

  server = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('unauthenticated requests receive 401 and mentorship has no wildcard CORS', async () => {
  const protectedEndpoints = [
    ['GET', '/api/auth/me'],
    ['GET', '/api/member/dashboard'],
    ['GET', '/api/admin/dashboard'],
    ['GET', '/api/admin/users'],
    ['POST', '/api/admin/users'],
    ['PATCH', '/api/admin/users/some-id'],
    ['GET', '/api/admin/escalations'],
    ['PATCH', '/api/admin/escalations/SOL-100000'],
    ['GET', '/api/mentorship/session'],
    ['DELETE', '/api/mentorship/session'],
    ['GET', '/api/mentorship/sessions/test_session'],
    ['DELETE', '/api/mentorship/sessions/test_session'],
    ['POST', '/api/mentorship/chat'],
    ['POST', '/api/mentorship/escalate'],
  ];

  for (const [method, endpoint] of protectedEndpoints) {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: method === 'POST' || method === 'PATCH' ? { 'Content-Type': 'application/json' } : {},
      body: method === 'POST' || method === 'PATCH' ? '{}' : undefined,
    });
    assert.equal(res.status, 401, `Expected 401 for ${method} ${endpoint}`);
  }

  // Public mentorship health & domains remain accessible without wildcard CORS
  const domainsRes = await fetch(`${baseUrl}/api/mentorship/domains`);
  assert.equal(domainsRes.status, 200);
  assert.equal(domainsRes.headers.get('access-control-allow-origin'), null);

  // Public self-registration does not exist
  const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'self', password: MEMBER_PASS, role: 'ADMIN' }),
  });
  assert.equal(registerRes.status, 404);
});

test('failed login returns generic message, rejects role injection, and rejects tampered cookies', async () => {
  const unknown = await loginAs(baseUrl, 'nonexistent_user', MEMBER_PASS);
  assert.equal(unknown.res.status, 401);
  assert.equal(unknown.body.error, 'Invalid username or password');

  const badPass = await loginAs(baseUrl, 'jane_member', 'WrongPassword!123');
  assert.equal(badPass.res.status, 401);
  assert.equal(badPass.body.error, 'Invalid username or password');

  const roleInjection = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'jane_member', password: MEMBER_PASS, role: 'ADMIN' }),
  });
  assert.equal(roleInjection.status, 400);

  const tamperedCookie = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: 'soluper_sid=s%3Afake-token.invalidsig' },
  });
  assert.equal(tamperedCookie.status, 401);
});

test('MEMBER login returns member redirection data, isolates mentorship & escalations in PostgreSQL, and blocks admin routes', async () => {
  const { res, body } = await loginAs(baseUrl, '  JANE_MEMBER ', MEMBER_PASS);
  assert.equal(res.status, 200);
  assert.equal(body.user.username, 'jane_member');
  assert.equal(body.user.displayName, 'Jane Member');
  assert.equal(body.user.role, 'MEMBER');
  assert.equal(body.redirectTo, '/member');
  assert.equal(body.user.passwordHash, undefined);

  const { rawSetCookie, cookiePair } = extractCookiePair(res);
  assert.match(rawSetCookie, /HttpOnly/i);
  assert.match(rawSetCookie, /SameSite=Lax/i);

  // Admin endpoints return 403
  for (const [method, endpoint] of [
    ['GET', '/api/admin/dashboard'],
    ['GET', '/api/admin/users'],
    ['POST', '/api/admin/users'],
    ['PATCH', '/api/admin/users/any-id'],
    ['GET', '/api/admin/escalations'],
    ['PATCH', '/api/admin/escalations/SOL-100000'],
  ]) {
    const forbidden = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: {
        Cookie: cookiePair,
        ...(method === 'POST' || method === 'PATCH' ? { 'Content-Type': 'application/json' } : {}),
      },
      body: method === 'POST' || method === 'PATCH' ? '{}' : undefined,
    });
    assert.equal(forbidden.status, 403, `Expected 403 for MEMBER on ${method} ${endpoint}`);
  }

  // Mentorship chat rejects client-supplied memberName (strict schema) and binds to req.user.id
  const spoofAttempt = await fetch(`${baseUrl}/api/mentorship/chat`, {
    method: 'POST',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      domain: 'Backend',
      memberName: 'Spoofed Name',
      message: 'Should fail strict validation',
    }),
  });
  assert.equal(spoofAttempt.status, 400);

  const chatRes = await fetch(`${baseUrl}/api/mentorship/chat`, {
    method: 'POST',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      domain: 'Backend',
      message: 'How do I structure Express auth middleware?',
    }),
  });
  assert.equal(chatRes.status, 200);
  const chatBody = await chatRes.json();
  assert.ok(chatBody.sessionId);

  const activeSessionRes = await fetch(`${baseUrl}/api/mentorship/session`, {
    headers: { Cookie: cookiePair },
  });
  assert.equal(activeSessionRes.status, 200);
  const activeSessionBody = await activeSessionRes.json();
  assert.equal(activeSessionBody.sessionId, chatBody.sessionId);
  assert.equal(activeSessionBody.messages.length, 2);

  // Escalation persists in EscalationTicket and appears only in Jane's member dashboard
  const escalateRes = await fetch(`${baseUrl}/api/mentorship/escalate`, {
    method: 'POST',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: chatBody.sessionId,
      domain: 'Backend',
      doubt: 'Need architecture review',
    }),
  });
  assert.equal(escalateRes.status, 201);
  const escalateBody = await escalateRes.json();
  assert.equal(escalateBody.ticket.memberName, 'Jane Member');
  assert.equal(escalateBody.ticket.memberUsername, 'jane_member');

  const memberDashRes = await fetch(`${baseUrl}/api/member/dashboard`, {
    headers: { Cookie: cookiePair },
  });
  assert.equal(memberDashRes.status, 200);
  const memberDashBody = await memberDashRes.json();
  assert.equal(memberDashBody.profile.username, 'jane_member');
  assert.equal(memberDashBody.myEscalations.length, 1);
  assert.equal(memberDashBody.summary, undefined);

  // Verify lastSeenAt updates safely when past the throttle window
  const sessionRecord = prisma._state.sessions.find((s) => s.userId === body.user.id);
  const staleTime = new Date(Date.now() - 5 * 60 * 1000);
  sessionRecord.lastSeenAt = staleTime;
  const refreshedRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookiePair },
  });
  assert.equal(refreshedRes.status, 200);
  assert.ok(sessionRecord.lastSeenAt > staleTime, 'Expected lastSeenAt to advance');
});

test('ADMIN manages users & escalations, hides audit metadata from API, and records audit logs', async () => {
  const { res, body } = await loginAs(baseUrl, 'root_admin', ADMIN_PASS);
  assert.equal(res.status, 200);
  assert.equal(body.user.role, 'ADMIN');
  assert.equal(body.redirectTo, '/admin');

  const { cookiePair } = extractCookiePair(res);

  // Admin dashboard returns summary only (never internal audit logs, password hashes, or sessions)
  const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Cookie: cookiePair },
  });
  assert.equal(dashRes.status, 200);
  const dashBody = await dashRes.json();
  assert.equal(dashBody.summary.activeAdmins, 1);
  assert.equal(dashBody.recentAuditLogs, undefined);

  // Cannot demote or deactivate final active ADMIN
  const demoteFinal = await fetch(`${baseUrl}/api/admin/users/${body.user.id}`, {
    method: 'PATCH',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'MEMBER' }),
  });
  assert.equal(demoteFinal.status, 409);

  const disableFinal = await fetch(`${baseUrl}/api/admin/users/${body.user.id}`, {
    method: 'PATCH',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal(disableFinal.status, 409);

  // Create a new MEMBER and verify cross-member isolation
  const createMemberRes = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'New_Dev.01',
      displayName: 'New Dev',
      password: 'NewDev!Password123',
      role: 'MEMBER',
    }),
  });
  assert.equal(createMemberRes.status, 201);
  const createdMember = (await createMemberRes.json()).user;
  assert.equal(createdMember.username, 'new_dev.01');

  const memberLogin = await loginAs(baseUrl, 'new_dev.01', 'NewDev!Password123');
  const memberCookie = extractCookiePair(memberLogin.res).cookiePair;

  // New member's dashboard must NOT expose Jane's escalation tickets
  const newMemberDash = await fetch(`${baseUrl}/api/member/dashboard`, {
    headers: { Cookie: memberCookie },
  });
  assert.equal((await newMemberDash.json()).myEscalations.length, 0);

  // New member cannot read Jane's mentorship session by ID
  const janeSessionId = prisma._state.mentorshipSessions[0].id;
  const crossAccess = await fetch(`${baseUrl}/api/mentorship/sessions/${janeSessionId}`, {
    headers: { Cookie: memberCookie },
  });
  assert.equal(crossAccess.status, 403);

  // Admin password reset revokes old sessions and writes USER_PASSWORD_RESET audit event
  const resetRes = await fetch(`${baseUrl}/api/admin/users/${createdMember.id}`, {
    method: 'PATCH',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'ResetDev!Password456' }),
  });
  assert.equal(resetRes.status, 200);
  const afterResetOldCookie = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: memberCookie },
  });
  assert.equal(afterResetOldCookie.status, 401);

  const oldPassLogin = await loginAs(baseUrl, 'new_dev.01', 'NewDev!Password123');
  assert.equal(oldPassLogin.res.status, 401);
  const newPassLogin = await loginAs(baseUrl, 'new_dev.01', 'ResetDev!Password456');
  assert.equal(newPassLogin.res.status, 200);

  // ADMIN cannot allot ADMIN or SUPERADMIN positions (403)
  const forbiddenAdminCreate = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'second_admin',
      displayName: 'Second Admin',
      password: 'SecondAdmin!Pass99',
      role: 'ADMIN',
    }),
  });
  assert.equal(forbiddenAdminCreate.status, 403);

  // SUPERADMIN allots second ADMIN and demotes -> verify USER_ROLE_CHANGED audit log
  const superLogin = await loginAs(baseUrl, 'root_superadmin', SUPER_PASS);
  assert.equal(superLogin.res.status, 200);
  const superCookie = extractCookiePair(superLogin.res).cookiePair;

  const createSecondAdminRes = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'second_admin',
      displayName: 'Second Admin',
      password: 'SecondAdmin!Pass99',
      role: 'ADMIN',
    }),
  });
  assert.equal(createSecondAdminRes.status, 201);
  const secondAdmin = (await createSecondAdminRes.json()).user;

  const demoteSecond = await fetch(`${baseUrl}/api/admin/users/${secondAdmin.id}`, {
    method: 'PATCH',
    headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'MEMBER', displayName: 'Former Admin' }),
  });
  assert.equal(demoteSecond.status, 200);

  // Admin moderates escalation ticket -> records ESCALATION_TICKET_MODERATED
  const escListRes = await fetch(`${baseUrl}/api/admin/escalations`, {
    headers: { Cookie: cookiePair },
  });
  assert.equal(escListRes.status, 200);
  const escListBody = await escListRes.json();
  const targetTicketId = escListBody.escalations[0].ticketId;

  const modRes = await fetch(`${baseUrl}/api/admin/escalations/${targetTicketId}`, {
    method: 'PATCH',
    headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Resolved', moderatorNote: 'Reviewed in office hours' }),
  });
  assert.equal(modRes.status, 200);
  const modBody = await modRes.json();
  assert.equal(modBody.ticket.status, 'Resolved');
  assert.equal(modBody.ticket.moderatorNote, 'Reviewed in office hours');

  // Verify audit trail captured all required event types without storing plaintext passwords
  const actions = new Set(prisma._state.auditLogs.map((a) => a.action));
  assert.ok(actions.has('LOGIN_SUCCESS'));
  assert.ok(actions.has('LOGIN_FAILED'));
  assert.ok(actions.has('ADMIN_USER_CREATED'));
  assert.ok(actions.has('USER_ROLE_CHANGED'));
  assert.ok(actions.has('USER_PASSWORD_RESET'));
  assert.ok(actions.has('USER_PROFILE_UPDATED'));
  assert.ok(actions.has('ESCALATION_TICKET_CREATED'));
  assert.ok(actions.has('ESCALATION_TICKET_MODERATED'));
  const serializedAudits = JSON.stringify(prisma._state.auditLogs);
  assert.ok(!serializedAudits.includes('ResetDev!Password456'));
});

test('disabled account is rejected both on active session and new login with audit log', async () => {
  const adminLogin = await loginAs(baseUrl, 'root_admin', ADMIN_PASS);
  const adminCookie = extractCookiePair(adminLogin.res).cookiePair;

  const memberLogin = await loginAs(baseUrl, 'jane_member', MEMBER_PASS);
  assert.equal(memberLogin.res.status, 200);
  const memberCookie = extractCookiePair(memberLogin.res).cookiePair;
  const memberId = memberLogin.body.user.id;

  const disableRes = await fetch(`${baseUrl}/api/admin/users/${memberId}`, {
    method: 'PATCH',
    headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal(disableRes.status, 200);

  const meAfterDisable = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: memberCookie },
  });
  assert.equal(meAfterDisable.status, 401);

  const loginAfterDisable = await loginAs(baseUrl, 'jane_member', MEMBER_PASS);
  assert.equal(loginAfterDisable.res.status, 401);
  assert.equal(loginAfterDisable.body.error, 'Invalid username or password');

  await fetch(`${baseUrl}/api/admin/users/${memberId}`, {
    method: 'PATCH',
    headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive: true }),
  });

  const actions = new Set(prisma._state.auditLogs.map((a) => a.action));
  assert.ok(actions.has('USER_DEACTIVATED'));
  assert.ok(actions.has('USER_ACTIVATED'));
});

test('logout revokes session and expired sessions are rejected', async () => {
  const login = await loginAs(baseUrl, 'jane_member', MEMBER_PASS);
  assert.equal(login.res.status, 200);
  const { cookiePair } = extractCookiePair(login.res);

  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookiePair },
  });
  assert.equal(logoutRes.status, 204);

  const afterLogout = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookiePair },
  });
  assert.equal(afterLogout.status, 401);

  const login2 = await loginAs(baseUrl, 'jane_member', MEMBER_PASS);
  const cookie2 = extractCookiePair(login2.res).cookiePair;
  const latestSession = [...prisma._state.sessions]
    .reverse()
    .find((s) => s.userId === login2.body.user.id && s.revokedAt === null);
  latestSession.expiresAt = new Date(Date.now() - 1000);

  const expiredRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie2 },
  });
  assert.equal(expiredRes.status, 401);
});

test('ADMIN sessions expire after 20 minutes of inactivity while MEMBER sessions stay active', async () => {
  const adminLogin = await loginAs(baseUrl, 'root_admin', ADMIN_PASS);
  assert.equal(adminLogin.res.status, 200);
  assert.equal(adminLogin.body.idleTimeoutMs, 20 * 60 * 1000);
  const adminCookie = extractCookiePair(adminLogin.res).cookiePair;

  const adminSession = [...prisma._state.sessions]
    .reverse()
    .find((s) => s.userId === adminLogin.body.user.id && s.revokedAt === null);

  // Active within 20 minutes (< 20 min) succeeds and refreshes lastSeenAt
  const nineteenMinsAgo = new Date(Date.now() - 19 * 60 * 1000);
  adminSession.lastSeenAt = nineteenMinsAgo;
  const activeRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(activeRes.status, 200);
  assert.ok(adminSession.lastSeenAt > nineteenMinsAgo, 'Expected active admin request to refresh lastSeenAt');

  // Idle >= 20 minutes revokes ADMIN session and returns 401 ADMIN_IDLE_TIMEOUT
  adminSession.lastSeenAt = new Date(Date.now() - (20 * 60 * 1000 + 1000));
  const timedOutRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(timedOutRes.status, 401);
  const timedOutBody = await timedOutRes.json();
  assert.equal(timedOutBody.code, 'ADMIN_IDLE_TIMEOUT');
  assert.ok(adminSession.revokedAt !== null, 'Expected idle ADMIN session to be revoked');
  assert.ok(
    prisma._state.auditLogs.some((a) => a.action === 'ADMIN_SESSION_IDLE_TIMEOUT'),
    'Expected ADMIN_SESSION_IDLE_TIMEOUT audit log entry',
  );

  // Replaying cookie after idle timeout stays rejected
  const replayRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(replayRes.status, 401);

  // MEMBER session idle for 25 minutes is NOT subject to the 20-minute admin timeout
  const memberLogin = await loginAs(baseUrl, 'jane_member', MEMBER_PASS);
  assert.equal(memberLogin.res.status, 200);
  assert.equal(memberLogin.body.idleTimeoutMs, null);
  const memberCookie = extractCookiePair(memberLogin.res).cookiePair;
  const memberSession = [...prisma._state.sessions]
    .reverse()
    .find((s) => s.userId === memberLogin.body.user.id && s.revokedAt === null);
  memberSession.lastSeenAt = new Date(Date.now() - 25 * 60 * 1000);

  const memberMeRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: memberCookie },
  });
  assert.equal(memberMeRes.status, 200);
  assert.equal((await memberMeRes.json()).idleTimeoutMs, null);
});

test('login rate-limiting enforces username and IP limits', async () => {
  const rateTestApp = createApp({
    prisma,
    loginRateLimiters: createLoginRateLimiters({ ipMax: 5, usernameMax: 2 }),
  });

  const rateServer = await new Promise((resolve) => {
    const srv = rateTestApp.listen(0, '127.0.0.1', () => resolve(srv));
  });

  try {
    const url = `http://127.0.0.1:${rateServer.address().port}`;
    const r1 = await loginAs(url, 'jane_member', 'WrongPass!1111');
    const r2 = await loginAs(url, 'jane_member', 'WrongPass!2222');
    const r3 = await loginAs(url, 'jane_member', 'WrongPass!3333');
    assert.equal(r1.res.status, 401);
    assert.equal(r2.res.status, 401);
    assert.equal(r3.res.status, 429);
  } finally {
    await new Promise((resolve) => rateServer.close(resolve));
  }
});

test('production mode serves Vite SPA fallback and isolates /api 404s with secure cookie options', async () => {
  assert.equal(getSessionCookieOptions({ secure: true }).secure, true);
  assert.equal(getSessionCookieOptions({ secure: true }).httpOnly, true);
  assert.equal(getSessionCookieOptions({ secure: true }).sameSite, 'lax');
  assert.equal(getSessionCookieOptions({ secure: false }).secure, false);

  const tempDist = await fs.mkdtemp(path.join(os.tmpdir(), 'soluper-dist-'));
  await fs.writeFile(
    path.join(tempDist, 'index.html'),
    '<!doctype html><html><body><div id="root">Soluper SPA</div></body></html>',
    'utf8',
  );

  const prodApp = createApp({
    prisma,
    serveClient: true,
    distDir: tempDist,
  });

  const prodServer = await new Promise((resolve) => {
    const srv = prodApp.listen(0, '127.0.0.1', () => resolve(srv));
  });

  try {
    const url = `http://127.0.0.1:${prodServer.address().port}`;

    const rootRes = await fetch(`${url}/`);
    assert.equal(rootRes.status, 200);
    assert.match(await rootRes.text(), /Soluper SPA/);

    const spaRouteRes = await fetch(`${url}/admin`);
    assert.equal(spaRouteRes.status, 200);
    assert.match(await spaRouteRes.text(), /Soluper SPA/);

    const unknownApiRes = await fetch(`${url}/api/does-not-exist`);
    assert.equal(unknownApiRes.status, 404);
    assert.deepEqual(await unknownApiRes.json(), { error: 'API endpoint not found.' });
  } finally {
    await new Promise((resolve) => prodServer.close(resolve));
    await fs.rm(tempDist, { recursive: true, force: true });
  }
});

test('username and passphrase validation accepts @ handles and 16+ char 2-class passphrases', () => {
  assert.deepEqual(validateUsername('  Soluper@2026 '), {
    valid: true,
    username: 'soluper@2026',
  });
  assert.equal(validateUsername('bad..name').valid, false);
  assert.equal(validateUsername('@leading').valid, false);
  assert.equal(validateUsername('trailing@').valid, false);

  assert.equal(validatePasswordStrength('short_pass', 'soluper@2026').valid, false);
  assert.equal(validatePasswordStrength('alllowercasepassphrase', 'soluper@2026').valid, false);
  assert.equal(validatePasswordStrength('soluper@2026_extra1!', 'soluper@2026').valid, false);
  assert.equal(validatePasswordStrength('admin_houseofsolupers', 'soluper@2026').valid, true);
});

test('withConnectionTimeouts appends default timeouts without overriding explicit params', () => {
  const withDefaults = new URL(
    withConnectionTimeouts(
      'postgresql://user:pass@ep-demo-pooler.aws.neon.tech/db?sslmode=require&channel_binding=require',
    ),
  );
  assert.equal(withDefaults.searchParams.get('sslmode'), 'require');
  assert.equal(withDefaults.searchParams.get('channel_binding'), 'require');
  assert.equal(withDefaults.searchParams.get('connect_timeout'), '30');
  assert.equal(withDefaults.searchParams.get('pool_timeout'), '30');

  const preserved = new URL(
    withConnectionTimeouts('postgresql://user:pass@localhost:5432/db?connect_timeout=10&pool_timeout=15'),
  );
  assert.equal(preserved.searchParams.get('connect_timeout'), '10');
  assert.equal(preserved.searchParams.get('pool_timeout'), '15');
  assert.equal(withConnectionTimeouts(''), '');
});

test('POST /api/member/password enforces MEMBER role, validates inputs, rotates sessions, and audits', async () => {
  const unauthRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      currentPassword: 'SomeOldPassword!1',
      newPassword: 'SomeNewPassword!2',
      confirmPassword: 'SomeNewPassword!2',
    }),
  });
  assert.equal(unauthRes.status, 401);

  const memberPass = 'MemberSelfPass!2026';
  const adminPass = 'AdminKeepIntact!2026';
  const otherMemberPass = 'OtherMemberPass!2026';
  const newPass = 'BrandNewStrong!2027';

  const member = await prisma.user.create({
    data: {
      username: 'self_pw_member',
      displayName: 'Self Pw Member',
      passwordHash: await hashPassword(memberPass),
      role: 'MEMBER',
      isActive: true,
    },
  });
  const otherMember = await prisma.user.create({
    data: {
      username: 'other_pw_member',
      displayName: 'Other Pw Member',
      passwordHash: await hashPassword(otherMemberPass),
      role: 'MEMBER',
      isActive: true,
    },
  });
  const admin = await prisma.user.create({
    data: {
      username: 'pw_check_admin',
      displayName: 'Pw Check Admin',
      passwordHash: await hashPassword(adminPass),
      role: 'ADMIN',
      isActive: true,
    },
  });

  const adminLogin = await loginAs(baseUrl, admin.username, adminPass);
  assert.equal(adminLogin.res.status, 200);
  const { cookiePair: adminCookie } = extractCookiePair(adminLogin.res);
  const adminBlockedRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
    },
    body: JSON.stringify({
      currentPassword: adminPass,
      newPassword: newPass,
      confirmPassword: newPass,
    }),
  });
  assert.equal(adminBlockedRes.status, 403);

  const otherHashBefore = (await prisma.user.findUnique({ where: { id: otherMember.id } })).passwordHash;

  const device1 = await loginAs(baseUrl, member.username, memberPass);
  const device2 = await loginAs(baseUrl, member.username, memberPass);
  assert.equal(device1.res.status, 200);
  assert.equal(device2.res.status, 200);
  const { cookiePair: device1Cookie } = extractCookiePair(device1.res);
  const { cookiePair: device2Cookie } = extractCookiePair(device2.res);

  // Reject tampered extra fields (e.g., userId/role)
  const extraFieldRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: device1Cookie,
    },
    body: JSON.stringify({
      currentPassword: memberPass,
      newPassword: newPass,
      confirmPassword: newPass,
      userId: otherMember.id,
    }),
  });
  assert.equal(extraFieldRes.status, 400);

  // Reject confirm mismatch
  const mismatchRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: device1Cookie,
    },
    body: JSON.stringify({
      currentPassword: memberPass,
      newPassword: newPass,
      confirmPassword: 'DifferentPassword!9',
    }),
  });
  assert.equal(mismatchRes.status, 400);

  // Reject weak password
  const weakRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: device1Cookie,
    },
    body: JSON.stringify({
      currentPassword: memberPass,
      newPassword: 'short',
      confirmPassword: 'short',
    }),
  });
  assert.equal(weakRes.status, 400);

  // Reject password containing username
  const usernameInPwRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: device1Cookie,
    },
    body: JSON.stringify({
      currentPassword: memberPass,
      newPassword: 'self_pw_member!2027',
      confirmPassword: 'self_pw_member!2027',
    }),
  });
  assert.equal(usernameInPwRes.status, 400);

  // Reject unchanged password
  const samePwRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: device1Cookie,
    },
    body: JSON.stringify({
      currentPassword: memberPass,
      newPassword: memberPass,
      confirmPassword: memberPass,
    }),
  });
  assert.equal(samePwRes.status, 400);

  // Reject wrong current password with HTTP 400 + INVALID_CURRENT_PASSWORD without killing session
  const wrongCurrentRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: device1Cookie,
    },
    body: JSON.stringify({
      currentPassword: 'WrongCurrentPass!9',
      newPassword: newPass,
      confirmPassword: newPass,
    }),
  });
  assert.equal(wrongCurrentRes.status, 400);
  const wrongCurrentBody = await wrongCurrentRes.json();
  assert.equal(wrongCurrentBody.code, 'INVALID_CURRENT_PASSWORD');

  const stillLoggedIn = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: device1Cookie },
  });
  assert.equal(stillLoggedIn.status, 200);

  // Valid password change rotates session and revokes all prior active sessions
  const okRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: device1Cookie,
    },
    body: JSON.stringify({
      currentPassword: memberPass,
      newPassword: newPass,
      confirmPassword: newPass,
    }),
  });
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.match(okBody.message, /password updated/i);
  const { cookiePair: rotatedCookie, rawSetCookie } = extractCookiePair(okRes);
  assert.match(rawSetCookie, /HttpOnly/i);
  assert.match(rawSetCookie, /SameSite=Lax/i);
  assert.notEqual(rotatedCookie, device1Cookie);

  // Old cookies from both devices are immediately rejected
  const oldDevice1Me = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: device1Cookie },
  });
  assert.equal(oldDevice1Me.status, 401);

  const oldDevice2Me = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: device2Cookie },
  });
  assert.equal(oldDevice2Me.status, 401);

  // New rotated cookie remains valid
  const rotatedMe = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: rotatedCookie },
  });
  assert.equal(rotatedMe.status, 200);
  assert.equal((await rotatedMe.json()).user.id, member.id);

  // Old password fails login, new password succeeds, and other member's hash is untouched
  const oldLogin = await loginAs(baseUrl, member.username, memberPass);
  assert.equal(oldLogin.res.status, 401);
  const newLogin = await loginAs(baseUrl, member.username, newPass);
  assert.equal(newLogin.res.status, 200);

  const otherHashAfter = (await prisma.user.findUnique({ where: { id: otherMember.id } })).passwordHash;
  assert.equal(otherHashAfter, otherHashBefore);

  // Audit log records USER_PASSWORD_CHANGED with no password leakage
  const auditEntry = prisma._state.auditLogs.find(
    (entry) => entry.action === 'USER_PASSWORD_CHANGED' && entry.actorUserId === member.id,
  );
  assert.ok(auditEntry, 'Expected USER_PASSWORD_CHANGED audit log entry');
  assert.equal(auditEntry.actorRole, 'MEMBER');
  assert.equal(auditEntry.targetUserId, member.id);
  assert.equal(auditEntry.entityType, 'USER');
  assert.equal(auditEntry.entityId, member.id);
  assert.equal(auditEntry.metadata.source, 'self_service');
  assert.equal(auditEntry.metadata.previousSessionsRevoked, 2);
  assert.equal(auditEntry.metadata.currentSessionRotated, true);
  assert.equal(JSON.stringify(auditEntry).includes(memberPass), false);
  assert.equal(JSON.stringify(auditEntry).includes(newPass), false);
});

test('POST /api/member/password rate limiter enforces 10 requests per 15 min per req.user.id', async () => {
  const passA = 'RateLimitPassA!2026';
  const passB = 'RateLimitPassB!2026';

  const memberA = await prisma.user.create({
    data: {
      username: 'pw_ratelimit_a',
      displayName: 'Pw RateLimit A',
      passwordHash: await hashPassword(passA),
      role: 'MEMBER',
      isActive: true,
    },
  });
  const memberB = await prisma.user.create({
    data: {
      username: 'pw_ratelimit_b',
      displayName: 'Pw RateLimit B',
      passwordHash: await hashPassword(passB),
      role: 'MEMBER',
      isActive: true,
    },
  });

  const loginA = await loginAs(baseUrl, memberA.username, passA);
  const loginB = await loginAs(baseUrl, memberB.username, passB);
  assert.equal(loginA.res.status, 200);
  assert.equal(loginB.res.status, 200);
  const { cookiePair: cookieA } = extractCookiePair(loginA.res);
  const { cookiePair: cookieB } = extractCookiePair(loginB.res);

  // First 10 authenticated requests for memberA are allowed through (returning 400 for wrong current password)
  for (let i = 0; i < 10; i += 1) {
    const res = await fetch(`${baseUrl}/api/member/password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieA,
      },
      body: JSON.stringify({
        currentPassword: 'WrongCurrentPass!9',
        newPassword: 'AnotherStrong!2027',
        confirmPassword: 'AnotherStrong!2027',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.code, 'INVALID_CURRENT_PASSWORD');
  }

  // 11th request for memberA within 15 minutes is rate-limited with HTTP 429
  const limitedRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookieA,
    },
    body: JSON.stringify({
      currentPassword: 'WrongCurrentPass!9',
      newPassword: 'AnotherStrong!2027',
      confirmPassword: 'AnotherStrong!2027',
    }),
  });
  assert.equal(limitedRes.status, 429);
  assert.ok(limitedRes.headers.get('ratelimit'), 'Expected draft-8 RateLimit header');
  const limitedBody = await limitedRes.json();
  assert.match(limitedBody.error, /too many password change attempts/i);

  // A different authenticated MEMBER from the same IP is unaffected (keyed by req.user.id)
  const memberBRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookieB,
    },
    body: JSON.stringify({
      currentPassword: 'WrongCurrentPass!9',
      newPassword: 'AnotherStrong!2027',
      confirmPassword: 'AnotherStrong!2027',
    }),
  });
  assert.equal(memberBRes.status, 400);
  assert.equal((await memberBRes.json()).code, 'INVALID_CURRENT_PASSWORD');

  // Unauthenticated requests are still rejected with 401 before hitting the limiter
  const unauthRes = await fetch(`${baseUrl}/api/member/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      currentPassword: 'WrongCurrentPass!9',
      newPassword: 'AnotherStrong!2027',
      confirmPassword: 'AnotherStrong!2027',
    }),
  });
  assert.equal(unauthRes.status, 401);
});

test('one SUPERADMIN cannot change or reset another SUPERADMIN password, while own password reset still works', async () => {
  const rootSuperLogin = await loginAs(baseUrl, 'root_superadmin', SUPER_PASS);
  assert.equal(rootSuperLogin.res.status, 200);
  const rootCookie = extractCookiePair(rootSuperLogin.res).cookiePair;

  const peerPass = 'PeerSuper!Strong99';
  const createPeerRes = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { Cookie: rootCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'peer_superadmin',
      displayName: 'Peer Superadmin',
      password: peerPass,
      role: 'SUPERADMIN',
    }),
  });
  assert.equal(createPeerRes.status, 201);
  const peerUser = (await createPeerRes.json()).user;

  const peerLogin = await loginAs(baseUrl, 'peer_superadmin', peerPass);
  assert.equal(peerLogin.res.status, 200);
  const peerCookie = extractCookiePair(peerLogin.res).cookiePair;

  // Another SUPERADMIN trying to change peer SUPERADMIN's password -> 403 Forbidden
  const blockedReset = await fetch(`${baseUrl}/api/admin/users/${peerUser.id}`, {
    method: 'PATCH',
    headers: { Cookie: rootCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'HijackedPeer!Pass123' }),
  });
  assert.equal(blockedReset.status, 403);

  // Even bundling role + password in one request targeting a peer SUPERADMIN must fail 403
  const blockedCombined = await fetch(`${baseUrl}/api/admin/users/${peerUser.id}`, {
    method: 'PATCH',
    headers: { Cookie: rootCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'MEMBER', password: 'HijackedPeer!Pass123' }),
  });
  assert.equal(blockedCombined.status, 403);

  // Peer SUPERADMIN's session and original password remain untouched
  const peerMeStillValid = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: peerCookie },
  });
  assert.equal(peerMeStillValid.status, 200);
  const peerOriginalLogin = await loginAs(baseUrl, 'peer_superadmin', peerPass);
  assert.equal(peerOriginalLogin.res.status, 200);

  // A SUPERADMIN can still reset their OWN password
  const newOwnPass = 'PeerOwnNew!Pass456';
  const ownReset = await fetch(`${baseUrl}/api/admin/users/${peerUser.id}`, {
    method: 'PATCH',
    headers: { Cookie: peerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: newOwnPass }),
  });
  assert.equal(ownReset.status, 200);
  const ownRelogin = await loginAs(baseUrl, 'peer_superadmin', newOwnPass);
  assert.equal(ownRelogin.res.status, 200);
});
