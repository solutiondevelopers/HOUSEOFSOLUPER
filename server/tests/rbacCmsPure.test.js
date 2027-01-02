import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, test } from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';

// Prevent default Prisma native DLL instantiation during mock-DB unit tests on non-x64 hosts
globalThis.__soluperPrisma = {};

const { env } = await import('../config/env.js');
const { hashSessionToken } = await import('../lib/session.js');
const { createAuthMiddleware } = await import('../middleware/auth.js');
const {
  createAdminPostsRouter,
  createMemberPostsRouter,
  createPublicPostsRouter,
} = await import('../routes/posts.js');
const {
  createAdminSiteContentRouter,
  createPublicSiteRouter,
  createSiteMediaUploadRouter,
} = await import('../routes/siteContent.js');
const { createSuperAdminRouter } = await import('../routes/superadmin.js');

function createCmsMockPrisma() {
  const users = [];
  const sessions = [];
  const auditLogs = [];
  const sections = [];
  const revisions = [];
  const media = [];
  const posts = [];

  const attachRelations = (row, include, select, map) => {
    const out = { ...row };
    for (const [relKey, fkKey] of Object.entries(map)) {
      if (include?.[relKey] || select?.[relKey]) {
        const u = users.find((x) => x.id === row[fkKey]) || null;
        out[relKey] = u
          ? { id: u.id, username: u.username, displayName: u.displayName, role: u.role }
          : null;
      }
    }
    return out;
  };

  const client = {
    _state: { users, sessions, auditLogs, sections, revisions, media, posts },
    async $transaction(fn) {
      return Array.isArray(fn) ? Promise.all(fn) : fn(client);
    },
    session: {
      async findUnique({ where }) {
        const s = sessions.find((x) => x.tokenHash === where.tokenHash);
        if (!s) return null;
        const u = users.find((x) => x.id === s.userId);
        return { ...s, user: u };
      },
      async update({ where, data }) {
        const s = sessions.find((x) => x.id === where.id);
        if (s) Object.assign(s, data);
        return s;
      },
      async updateMany({ where, data }) {
        let count = 0;
        for (const s of sessions) {
          if (s.userId === where.userId && s.revokedAt === null) {
            Object.assign(s, data);
            count += 1;
          }
        }
        return { count };
      },
    },
    user: {
      async count({ where = {} } = {}) {
        return users.filter((u) => {
          if (where.role !== undefined && u.role !== where.role) return false;
          if (where.isActive !== undefined && u.isActive !== where.isActive) return false;
          return true;
        }).length;
      },
      async findUnique({ where }) {
        return users.find((u) => (where.id ? u.id === where.id : u.username === where.username)) || null;
      },
      async findMany({ where = {} } = {}) {
        return users.filter((u) => (where.isActive === undefined ? true : u.isActive === where.isActive));
      },
      async update({ where, data }) {
        const u = users.find((x) => x.id === where.id);
        Object.assign(u, data, { updatedAt: new Date() });
        return u;
      },
      async delete({ where }) {
        const idx = users.findIndex((x) => x.id === where.id);
        return users.splice(idx, 1)[0];
      },
    },
    auditLog: {
      async create({ data }) {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        auditLogs.push(row);
        return row;
      },
      async count() {
        return auditLogs.length;
      },
      async findMany({ where = {}, include, select, take = 80 } = {}) {
        return auditLogs
          .filter((l) => {
            if (where.action && l.action !== where.action) return false;
            if (where.entityType && l.entityType !== where.entityType) return false;
            if (where.actorRole && l.actorRole !== where.actorRole) return false;
            return true;
          })
          .slice(-take)
          .reverse()
          .map((l) =>
            attachRelations(l, include, select, {
              actor: 'actorUserId',
              target: 'targetUserId',
              revertedBy: 'revertedByUserId',
            }),
          );
      },
    },
    siteContentSection: {
      async findUnique({ where }) {
        return sections.find((s) => s.sectionKey === where.sectionKey) || null;
      },
      async findMany({ where = {}, include, select } = {}) {
        return sections
          .filter((s) => (where.isDeleted === undefined ? true : s.isDeleted === where.isDeleted))
          .map((s) =>
            attachRelations(s, include, select, {
              updatedBy: 'updatedByUserId',
              deletedBy: 'deletedByUserId',
            }),
          );
      },
      async count({ where = {} } = {}) {
        return sections.filter((s) => s.isDeleted === where.isDeleted).length;
      },
      async upsert({ where, create, update }) {
        const existing = sections.find((s) => s.sectionKey === where.sectionKey);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const row = { createdAt: new Date(), updatedAt: new Date(), isDeleted: false, ...create };
        sections.push(row);
        return row;
      },
      async update({ where, data }) {
        const s = sections.find((x) => x.sectionKey === where.sectionKey);
        Object.assign(s, data, { updatedAt: new Date() });
        return s;
      },
      async delete({ where }) {
        const idx = sections.findIndex((x) => x.sectionKey === where.sectionKey);
        return sections.splice(idx, 1)[0];
      },
    },
    siteContentRevision: {
      async findUnique({ where, include, select }) {
        const r = revisions.find((x) => x.id === where.id);
        return r
          ? attachRelations(r, include, select, { editor: 'editorUserId', revertedBy: 'revertedByUserId' })
          : null;
      },
      async findMany({ where = {}, include, select } = {}) {
        return revisions
          .filter((r) => {
            if (where.editorRole && r.editorRole !== where.editorRole) return false;
            if ('revertedAt' in where && r.revertedAt !== where.revertedAt) return false;
            return true;
          })
          .slice()
          .reverse()
          .map((r) =>
            attachRelations(r, include, select, { editor: 'editorUserId', revertedBy: 'revertedByUserId' }),
          );
      },
      async count({ where = {} } = {}) {
        return revisions.filter((r) => {
          if (where.editorRole && r.editorRole !== where.editorRole) return false;
          if ('revertedAt' in where && r.revertedAt !== where.revertedAt) return false;
          return true;
        }).length;
      },
      async create({ data }) {
        const row = { id: crypto.randomUUID(), revertedAt: null, createdAt: new Date(), ...data };
        revisions.push(row);
        return row;
      },
      async update({ where, data }) {
        const r = revisions.find((x) => x.id === where.id);
        Object.assign(r, data);
        return r;
      },
    },
    siteMedia: {
      async create({ data }) {
        const row = { id: crypto.randomUUID(), isDeleted: false, createdAt: new Date(), ...data };
        media.push(row);
        return row;
      },
      async findUnique({ where }) {
        return media.find((m) => m.id === where.id) || null;
      },
      async findMany({ where = {}, include, select } = {}) {
        return media
          .filter((m) => (where.isDeleted === undefined ? true : m.isDeleted === where.isDeleted))
          .map((m) =>
            attachRelations(m, include, select, {
              uploadedBy: 'uploadedByUserId',
              deletedBy: 'deletedByUserId',
            }),
          );
      },
      async count({ where = {} } = {}) {
        return media.filter((m) => m.isDeleted === where.isDeleted).length;
      },
      async update({ where, data }) {
        const m = media.find((x) => x.id === where.id);
        Object.assign(m, data);
        return m;
      },
      async delete({ where }) {
        const idx = media.findIndex((x) => x.id === where.id);
        return media.splice(idx, 1)[0];
      },
    },
    blogPost: {
      async create({ data, include, select }) {
        const row = { id: crypto.randomUUID(), isDeleted: false, createdAt: new Date(), updatedAt: new Date(), ...data };
        posts.push(row);
        return attachRelations(row, include, select, {
          author: 'authorUserId',
          reviewedBy: 'reviewedByUserId',
        });
      },
      async findUnique({ where, include, select }) {
        const p = posts.find((x) => (where.id ? x.id === where.id : x.slug === where.slug));
        return p
          ? attachRelations(p, include, select, {
              author: 'authorUserId',
              reviewedBy: 'reviewedByUserId',
              deletedBy: 'deletedByUserId',
            })
          : null;
      },
      async findMany({ where = {}, include, select } = {}) {
        return posts
          .filter((p) => {
            if (where.status && p.status !== where.status) return false;
            if (where.isDeleted !== undefined && p.isDeleted !== where.isDeleted) return false;
            if (where.authorUserId && p.authorUserId !== where.authorUserId) return false;
            if (where.targetSection && p.targetSection !== where.targetSection) return false;
            return true;
          })
          .map((p) =>
            attachRelations(p, include, select, {
              author: 'authorUserId',
              reviewedBy: 'reviewedByUserId',
              deletedBy: 'deletedByUserId',
            }),
          );
      },
      async count({ where = {} } = {}) {
        return posts.filter((p) => {
          if (where.status && p.status !== where.status) return false;
          if (where.isDeleted !== undefined && p.isDeleted !== where.isDeleted) return false;
          return true;
        }).length;
      },
      async update({ where, data, include, select }) {
        const p = posts.find((x) => x.id === where.id);
        Object.assign(p, data, { updatedAt: new Date() });
        return attachRelations(p, include, select, {
          author: 'authorUserId',
          reviewedBy: 'reviewedByUserId',
          deletedBy: 'deletedByUserId',
        });
      },
      async delete({ where }) {
        const idx = posts.findIndex((x) => x.id === where.id);
        return posts.splice(idx, 1)[0];
      },
    },
  };

  return client;
}

function issueSignedSessionCookie(user) {
  const rawToken = crypto.randomBytes(24).toString('hex');
  prisma._state.sessions.push({
    id: crypto.randomUUID(),
    tokenHash: hashSessionToken(rawToken),
    userId: user.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    createdAt: new Date(),
    lastSeenAt: new Date(),
    revokedAt: null,
  });

  const sig = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(rawToken)
    .digest('base64')
    .replace(/=+$/, '');
  return `${env.sessionCookieName}=${encodeURIComponent(`s:${rawToken}.${sig}`)}`;
}

let prisma;
let server;
let baseUrl;
let superCookie;
let adminCookie;
let memberCookie;

before(async () => {
  prisma = createCmsMockPrisma();
  const superUser = { id: 'u-super', username: 'root_super', displayName: 'Root Super', role: 'SUPERADMIN', isActive: true };
  const adminUser = { id: 'u-admin', username: 'ops_admin', displayName: 'Ops Admin', role: 'ADMIN', isActive: true };
  const memberUser = { id: 'u-member', username: 'jane_member', displayName: 'Jane Member', role: 'MEMBER', isActive: true };
  prisma._state.users.push(superUser, adminUser, memberUser);

  superCookie = issueSignedSessionCookie(superUser);
  adminCookie = issueSignedSessionCookie(adminUser);
  memberCookie = issueSignedSessionCookie(memberUser);

  const app = express();
  const { requireAuth, requireRole } = createAuthMiddleware(prisma);
  app.use(cookieParser(env.sessionSecret));
  app.use('/api/site', createSiteMediaUploadRouter({ prisma, requireAuth, requireRole }));
  app.use(express.json({ limit: '64kb' }));
  app.use('/api/site', createPublicSiteRouter({ prisma }));
  app.use('/api/posts', createPublicPostsRouter({ prisma }));
  app.use('/api/member/posts', createMemberPostsRouter({ prisma, requireAuth, requireRole }));
  app.use('/api/admin/site-content', createAdminSiteContentRouter({ prisma, requireAuth, requireRole }));
  app.use('/api/admin/posts', createAdminPostsRouter({ prisma, requireAuth, requireRole }));
  app.use('/api/superadmin', createSuperAdminRouter({ prisma, requireAuth, requireRole }));

  server = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('ADMIN updates Solupers Portfolio content + uploads media, MEMBER is blocked, and SUPERADMIN reverts ADMIN edit', async () => {
  const memCms = await fetch(`${baseUrl}/api/admin/site-content/hero`, {
    method: 'PUT',
    headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { line1: 'HACK' } }),
  });
  assert.equal(memCms.status, 403);

  const adminSuper = await fetch(`${baseUrl}/api/superadmin/overview`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(adminSuper.status, 403);

  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const mediaRes = await fetch(`${baseUrl}/api/site/media`, {
    method: 'POST',
    headers: { Cookie: adminCookie, 'Content-Type': 'image/png', 'x-file-name': 'banner.png' },
    body: pngHeader,
  });
  assert.equal(mediaRes.status, 201);
  const mediaBody = await mediaRes.json();
  assert.match(mediaBody.media.url, /^\/api\/site\/media\//);

  const fetchMedia = await fetch(`${baseUrl}${mediaBody.media.url}`);
  assert.equal(fetchMedia.status, 200);
  assert.equal(fetchMedia.headers.get('content-type'), 'image/png');

  const editRes = await fetch(`${baseUrl}/api/admin/site-content/hero`, {
    method: 'PUT',
    headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      summary: 'Admin typo headline edit',
      baselineData: { line1: 'SOLVE FUTURE' },
      data: { line1: 'MISTAKEN HEADLINE' },
    }),
  });
  assert.equal(editRes.status, 200);
  const editBody = await editRes.json();

  const publicRes1 = await fetch(`${baseUrl}/api/site/content`);
  assert.equal((await publicRes1.json()).sections.hero.data.line1, 'MISTAKEN HEADLINE');

  const revertRes = await fetch(`${baseUrl}/api/superadmin/revisions/${editBody.revision.id}/revert`, {
    method: 'POST',
    headers: { Cookie: superCookie },
  });
  assert.equal(revertRes.status, 200);

  const publicRes2 = await fetch(`${baseUrl}/api/site/content`);
  assert.equal((await publicRes2.json()).sections.hero.data.line1, 'SOLVE FUTURE');
});

test('MEMBER can directly publish blogs with source/tags, soft-delete own post, and SUPERADMIN can restore or purge', async () => {
  // Invalid source URL is rejected with 400
  const badSource = await fetch(`${baseUrl}/api/member/posts`, {
    method: 'POST',
    headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Bad Source Test',
      targetSection: 'blogs',
      summary: 'Testing invalid source URL validation.',
      content: 'Long enough valid article body content.',
      sourceUrl: 'javascript:alert(1)',
      status: 'PUBLISHED',
    }),
  });
  assert.equal(badSource.status, 400);

  // MEMBER can publish directly to main site with sourceName, sourceUrl, and tags
  const directPub = await fetch(`${baseUrl}/api/member/posts`, {
    method: 'POST',
    headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Member Direct Engineering Post',
      targetSection: 'blogs',
      summary: 'Published directly by a club member for everyone to read.',
      content: 'Detailed member article body explaining Postgres & cloud architecture.',
      sourceName: 'Solupers Field Research',
      sourceUrl: 'https://houseofsolupers.com/notes',
      tags: ['Postgres', 'Architecture'],
      status: 'PUBLISHED',
    }),
  });
  assert.equal(directPub.status, 201);
  const directJson = await directPub.json();
  assert.equal(directJson.post.status, 'PUBLISHED');
  assert.equal(directJson.post.sourceName, 'Solupers Field Research');
  assert.equal(directJson.post.sourceUrl, 'https://houseofsolupers.com/notes');
  assert.deepEqual(directJson.post.tags, ['Postgres', 'Architecture']);

  const afterDirectPub = await (await fetch(`${baseUrl}/api/posts?section=blogs`)).json();
  assert.ok(afterDirectPub.posts.some((p) => p.id === directJson.post.id));

  // MEMBER still cannot access Admin/Superadmin moderation endpoints
  const forbiddenMod = await fetch(`${baseUrl}/api/admin/posts/${directJson.post.id}/moderate`, {
    method: 'PATCH',
    headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'REJECTED' }),
  });
  assert.equal(forbiddenMod.status, 403);

  // Clean up direct post so rest of lifecycle check starts from 1 post flow cleanly
  await fetch(`${baseUrl}/api/member/posts/${directJson.post.id}`, {
    method: 'DELETE',
    headers: { Cookie: memberCookie },
  });
  await fetch(`${baseUrl}/api/superadmin/purge`, {
    method: 'DELETE',
    headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ entityType: 'BLOG_POST', id: directJson.post.id }),
  });

  const submitRes = await fetch(`${baseUrl}/api/member/posts`, {
    method: 'POST',
    headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Live Soluper Guide',
      targetSection: 'blogs',
      summary: 'How we build distributed tools.',
      content: 'Long-form guide body content here.',
      status: 'SUBMITTED',
    }),
  });
  assert.equal(submitRes.status, 201);
  const createdPost = (await submitRes.json()).post;

  const pubRes = await fetch(`${baseUrl}/api/admin/posts/${createdPost.id}/moderate`, {
    method: 'PATCH',
    headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'PUBLISHED', reviewNote: 'Great writeup!' }),
  });
  assert.equal(pubRes.status, 200);

  const publicPosts1 = await (await fetch(`${baseUrl}/api/posts?section=blogs`)).json();
  assert.equal(publicPosts1.posts.length, 1);

  const delRes = await fetch(`${baseUrl}/api/member/posts/${createdPost.id}`, {
    method: 'DELETE',
    headers: { Cookie: memberCookie },
  });
  assert.equal(delRes.status, 200);

  const publicPosts2 = await (await fetch(`${baseUrl}/api/posts?section=blogs`)).json();
  assert.equal(publicPosts2.posts.length, 0);

  const deletedVault = await (
    await fetch(`${baseUrl}/api/superadmin/deleted`, { headers: { Cookie: superCookie } })
  ).json();
  assert.equal(deletedVault.deletedPosts.length, 1);
  assert.equal(deletedVault.deletedPosts[0].deletedBy.username, 'jane_member');

  const restoreRes = await fetch(`${baseUrl}/api/superadmin/restore`, {
    method: 'POST',
    headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ entityType: 'BLOG_POST', id: createdPost.id }),
  });
  assert.equal(restoreRes.status, 200);

  const publicPosts3 = await (await fetch(`${baseUrl}/api/posts?section=blogs`)).json();
  assert.equal(publicPosts3.posts.length, 1);

  const purgeRes = await fetch(`${baseUrl}/api/superadmin/purge`, {
    method: 'DELETE',
    headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ entityType: 'BLOG_POST', id: createdPost.id }),
  });
  assert.equal(purgeRes.status, 200);
  const publicPosts4 = await (await fetch(`${baseUrl}/api/posts?section=blogs`)).json();
  assert.equal(publicPosts4.posts.length, 0);
});

test('ADMIN/SUPERADMIN can update club events, achievements, and surveys; MEMBER is blocked with 403', async () => {
  const eventsPayload = {
    data: {
      items: [
        {
          id: 1,
          title: 'Club Hackathon',
          date: 'August 15, 2026',
          time: '10:00 AM',
          location: 'Campus',
          desc: 'Annual build sprint',
          tag: 'Hackathon',
          image: 'https://houseofsolupers.com/api/site/media/cmed_evt_01',
          status: 'Registration Open',
        },
      ],
    },
    summary: 'Updated event photo',
  };

  const albumPayload = {
    data: {
      items: [
        {
          id: 'club-ach-1',
          title: 'SIH Winners',
          desc: 'Club victory',
          date: '2026',
          location: 'Pune',
          badge: 'Winner',
          badgeType: 'winner',
          cover: '/api/site/media/cmed_ach_01',
          photos: ['/api/site/media/cmed_ach_01'],
          sizeClass: 'md:col-span-1 lg:col-span-2',
          icon: 'trophy',
        },
      ],
    },
  };

  // MEMBER blocked on all 3 club sections
  for (const [key, body] of [
    ['events', eventsPayload],
    ['clubAchievements', albumPayload],
    ['clubSurveys', albumPayload],
  ]) {
    const res = await fetch(`${baseUrl}/api/admin/site-content/${key}`, {
      method: 'PUT',
      headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, 403);
  }

  // ADMIN succeeds on events and clubAchievements
  const evtRes = await fetch(`${baseUrl}/api/admin/site-content/events`, {
    method: 'PUT',
    headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(eventsPayload),
  });
  assert.equal(evtRes.status, 200);

  const achRes = await fetch(`${baseUrl}/api/admin/site-content/clubAchievements`, {
    method: 'PUT',
    headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(albumPayload),
  });
  assert.equal(achRes.status, 200);

  // SUPERADMIN succeeds on clubSurveys
  const survRes = await fetch(`${baseUrl}/api/admin/site-content/clubSurveys`, {
    method: 'PUT',
    headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(albumPayload),
  });
  assert.equal(survRes.status, 200);

  // Public content endpoint exposes all 3 updated sections
  const publicJson = await (await fetch(`${baseUrl}/api/site/content`)).json();
  assert.equal(publicJson.sections.events.data.items[0].title, 'Club Hackathon');
  assert.equal(publicJson.sections.clubAchievements.data.items[0].title, 'SIH Winners');
  assert.equal(publicJson.sections.clubSurveys.data.items[0].title, 'SIH Winners');

  // Legacy Map Eras: MEMBER and ADMIN blocked (403), SUPERADMIN allowed (200)
  const eraPayload = {
    data: {
      items: [
        {
          id: 'era-4',
          year: 'Era IV President (Jan 2027 - June 2027)',
          leader: 'Aarav & Meera',
          role: 'President',
          desc: 'Leading the next chapter of Solution Developers.',
        },
      ],
    },
    summary: 'Added Era IV',
  };
  const memberEraRes = await fetch(`${baseUrl}/api/admin/site-content/legacyEras`, {
    method: 'PUT',
    headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(eraPayload),
  });
  assert.equal(memberEraRes.status, 403);

  const adminEraRes = await fetch(`${baseUrl}/api/admin/site-content/legacyEras`, {
    method: 'PUT',
    headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(eraPayload),
  });
  assert.equal(adminEraRes.status, 403);

  const superEraRes = await fetch(`${baseUrl}/api/admin/site-content/legacyEras`, {
    method: 'PUT',
    headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(eraPayload),
  });
  assert.equal(superEraRes.status, 200);

  const publicAfterEra = await (await fetch(`${baseUrl}/api/site/content`)).json();
  assert.equal(
    publicAfterEra.sections.legacyEras.data.items[0].year,
    'Era IV President (Jan 2027 - June 2027)',
  );

  // Journey Timeline: MEMBER and ADMIN blocked (403), SUPERADMIN allowed (200)
  const journeyPayload = {
    data: {
      items: [
        {
          id: 'milestone-1',
          date: 'September 2026',
          title: 'Annual Tech Summit',
          tag: 'Summit',
          desc: 'Club-wide engineering summit.',
          iconName: 'Trophy',
        },
      ],
    },
    summary: 'Added milestone',
  };
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/legacyJourney`, {
        method: 'PUT',
        headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(journeyPayload),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/legacyJourney`, {
        method: 'PUT',
        headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(journeyPayload),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/legacyJourney`, {
        method: 'PUT',
        headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(journeyPayload),
      })
    ).status,
    200,
  );
  const publicAfterJourney = await (await fetch(`${baseUrl}/api/site/content`)).json();
  assert.equal(
    publicAfterJourney.sections.legacyJourney.data.items[0].title,
    'Annual Tech Summit',
  );

  // Projects: MEMBER and ADMIN blocked (403), SUPERADMIN allowed (200)
  const projectsPayload = {
    data: {
      items: [
        {
          id: 'proj-1',
          title: 'Solupers Portal',
          desc: 'Club operating system.',
          tags: ['React', 'Node.js'],
          iconName: 'Rocket',
        },
      ],
    },
    summary: 'Added project',
  };
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/projects`, {
        method: 'PUT',
        headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(projectsPayload),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/projects`, {
        method: 'PUT',
        headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(projectsPayload),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/projects`, {
        method: 'PUT',
        headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(projectsPayload),
      })
    ).status,
    200,
  );
  const publicAfterProjects = await (await fetch(`${baseUrl}/api/site/content`)).json();
  assert.equal(
    publicAfterProjects.sections.projects.data.items[0].title,
    'Solupers Portal',
  );

  // Collaborations: MEMBER and ADMIN blocked (403), SUPERADMIN allowed (200), traversal rejected (400)
  const collabsPayload = {
    data: {
      items: [
        {
          id: 'aws-sbg',
          name: 'AWS SBG',
          subtitle: 'AWS Student Builder Group',
          desc: 'Cloud community.',
          logo: '/images/collaborations/aws-logo.svg',
          url: 'https://builder.aws.com',
        },
      ],
    },
    summary: 'Updated collabs',
  };
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/collaborations`, {
        method: 'PUT',
        headers: { Cookie: memberCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(collabsPayload),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/collaborations`, {
        method: 'PUT',
        headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(collabsPayload),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/collaborations`, {
        method: 'PUT',
        headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: {
            items: [
              {
                name: 'Bad',
                desc: 'Traversal attempt',
                logo: '/images/../secret.svg',
              },
            ],
          },
        }),
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/api/admin/site-content/collaborations`, {
        method: 'PUT',
        headers: { Cookie: superCookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(collabsPayload),
      })
    ).status,
    200,
  );
  const publicAfterCollabs = await (await fetch(`${baseUrl}/api/site/content`)).json();
  assert.equal(
    publicAfterCollabs.sections.collaborations.data.items[0].name,
    'AWS SBG',
  );
});
