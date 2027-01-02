import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SOLUPERS_DATA } from '../../prisma/solupersSeedData.js';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/password.js';
import { seedProfiles } from '../lib/profileSeed.js';

function createProfilesMockPrisma() {
  const users = [];
  const sessions = [];
  const auditLogs = [];
  const profiles = [];
  const blogPosts = [];
  let seq = 1;

  const pickFields = (row, select) => {
    if (!row) return null;
    if (!select) return { ...row };
    const out = {};
    for (const [key, val] of Object.entries(select)) {
      if (val && typeof val === 'object' && val.select) {
        out[key] = row[key] ? pickFields(row[key], val.select) : null;
      } else if (val) {
        out[key] = row[key];
      }
    }
    return out;
  };

  const attachUserToProfile = (profile) => {
    if (!profile) return null;
    const linkedUser = profile.userId
      ? users.find((u) => u.id === profile.userId) || null
      : null;
    return { ...profile, user: linkedUser };
  };

  const client = {
    $queryRaw: async () => [{ '?column?': 1 }],
    $transaction: async (ops) => {
      if (typeof ops === 'function') {
        return ops(client);
      }
      const res = [];
      for (const op of ops) {
        res.push(await op);
      }
      return res;
    },
    user: {
      count: async ({ where } = {}) =>
        users.filter((u) => {
          if (where?.role && u.role !== where.role) return false;
          if (where?.isActive !== undefined && u.isActive !== where.isActive) return false;
          return true;
        }).length,
      findUnique: async ({ where, select }) => {
        const found = users.find((u) =>
          where.id ? u.id === where.id : u.username === where.username,
        );
        return pickFields(found, select);
      },
      findMany: async ({ select } = {}) => users.map((u) => pickFields(u, select)),
      create: async ({ data, select }) => {
        const now = new Date();
        const user = {
          id: `usr-${seq++}`,
          username: data.username,
          displayName: data.displayName,
          passwordHash: data.passwordHash,
          role: data.role || 'MEMBER',
          isActive: data.isActive ?? true,
          createdAt: now,
          updatedAt: now,
          lastLoginAt: null,
        };
        users.push(user);
        return pickFields(user, select);
      },
      update: async ({ where, data, select }) => {
        const user = users.find((u) => u.id === where.id);
        if (!user) return null;
        Object.assign(user, data, { updatedAt: new Date() });
        return pickFields(user, select);
      },
    },
    session: {
      create: async ({ data }) => {
        const s = { id: `ses-${seq++}`, revokedAt: null, createdAt: new Date(), ...data };
        sessions.push(s);
        return s;
      },
      findUnique: async ({ where, include }) => {
        const s = sessions.find((item) => item.tokenHash === where.tokenHash);
        if (!s) return null;
        if (!include?.user) return { ...s };
        const user = users.find((u) => u.id === s.userId) || null;
        return { ...s, user: pickFields(user, include.user.select) };
      },
      update: async ({ where, data }) => {
        const s = sessions.find((item) => item.id === where.id);
        if (s) Object.assign(s, data);
        return s;
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (const s of sessions) {
          if (where.userId && s.userId !== where.userId) continue;
          if (where.revokedAt === null && s.revokedAt !== null) continue;
          Object.assign(s, data);
          count += 1;
        }
        return { count };
      },
      count: async () => 0,
    },
    auditLog: {
      create: async ({ data }) => {
        const log = { id: `aud-${seq++}`, createdAt: new Date(), ...data };
        auditLogs.push(log);
        return log;
      },
    },
    mentorshipSession: { findFirst: async () => null, findUnique: async () => null },
    escalationTicket: { count: async () => 0, findMany: async () => [] },
    soluperProfile: {
      findMany: async ({ orderBy, select } = {}) => {
        let list = profiles.map(attachUserToProfile);
        if (orderBy?.orderIndex === 'asc') {
          list = list.sort((a, b) => a.orderIndex - b.orderIndex || a.id - b.id);
        }
        return list.map((p) => pickFields(p, select));
      },
      findUnique: async ({ where, select }) => {
        const found = profiles.find((p) => {
          if (where.id !== undefined) return p.id === where.id;
          if (where.userId !== undefined) return p.userId === where.userId;
          return false;
        });
        return pickFields(attachUserToProfile(found), select);
      },
      create: async ({ data, select }) => {
        if (profiles.some((p) => p.id === data.id)) {
          const err = new Error('Unique constraint failed on id');
          err.code = 'P2002';
          throw err;
        }
        if (data.userId && profiles.some((p) => p.userId === data.userId)) {
          const err = new Error('Unique constraint failed on userId');
          err.code = 'P2002';
          throw err;
        }
        const now = new Date();
        const created = {
          orderIndex: 0,
          userId: null,
          roleGroup: null,
          commits: 0,
          projects: 0,
          skills: [],
          social: {},
          featured: false,
          personalAchievements: [],
          photoData: null,
          photoMimeType: null,
          photoUpdatedAt: null,
          createdAt: now,
          updatedAt: now,
          ...data,
        };
        profiles.push(created);
        return pickFields(attachUserToProfile(created), select);
      },
      update: async ({ where, data, select }) => {
        const target = profiles.find((p) =>
          where.id !== undefined ? p.id === where.id : p.userId === where.userId,
        );
        if (!target) return null;
        if (
          data.userId &&
          profiles.some((p) => p.id !== target.id && p.userId === data.userId)
        ) {
          const err = new Error('Unique constraint failed on userId');
          err.code = 'P2002';
          throw err;
        }
        Object.assign(target, data, { updatedAt: new Date() });
        return pickFields(attachUserToProfile(target), select);
      },
    },
    blogPost: {
      findMany: async ({ where = {}, orderBy, select } = {}) => {
        let list = blogPosts.filter((p) => {
          if (where.authorUserId !== undefined && p.authorUserId !== where.authorUserId) return false;
          if (where.status !== undefined && p.status !== where.status) return false;
          if (where.isDeleted !== undefined && p.isDeleted !== where.isDeleted) return false;
          return true;
        });
        if (Array.isArray(orderBy)) {
          list = list.slice().reverse();
        }
        return list.map((p) => {
          const author = users.find((u) => u.id === p.authorUserId) || null;
          return pickFields({ ...p, author }, select);
        });
      },
    },
    _state: { users, sessions, auditLogs, profiles, blogPosts },
  };

  return client;
}

async function startServer(prisma) {
  const app = createApp({ prisma, serveClient: false });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

async function loginAs(baseUrl, username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.equal(res.status, 200);
  const cookie = (res.headers.get('set-cookie') || '').split(';')[0];
  return cookie;
}

let prisma;
let server;
let baseUrl;
let aliceUser;
let bobUser;
let superUser;

before(async () => {
  prisma = createProfilesMockPrisma();
  const [adminHash, superHash, aliceHash, bobHash, unlinkedHash] = await Promise.all([
    hashPassword('AdminStrong!2026'),
    hashPassword('SuperStrong!2026'),
    hashPassword('AliceStrong!2026'),
    hashPassword('BobStrong!2026'),
    hashPassword('UnlinkedStrong!2026'),
  ]);

  await prisma.user.create({
    data: {
      username: 'profile_admin',
      displayName: 'Portal Admin Account',
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
    },
  });
  superUser = await prisma.user.create({
    data: {
      username: 'profile_superadmin',
      displayName: 'Portal Superadmin Account',
      passwordHash: superHash,
      role: 'SUPERADMIN',
      isActive: true,
    },
  });
  aliceUser = await prisma.user.create({
    data: {
      username: 'alice_member',
      displayName: 'Alice Account Name',
      passwordHash: aliceHash,
      role: 'MEMBER',
      isActive: true,
    },
  });
  bobUser = await prisma.user.create({
    data: {
      username: 'bob_member',
      displayName: 'Bob Account Name',
      passwordHash: bobHash,
      role: 'MEMBER',
      isActive: true,
    },
  });
  await prisma.user.create({
    data: {
      username: 'unlinked_member',
      displayName: 'Unlinked Member',
      passwordHash: unlinkedHash,
      role: 'MEMBER',
      isActive: true,
    },
  });

  await seedProfiles(prisma, SOLUPERS_DATA);
  const started = await startServer(prisma);
  server = started.server;
  baseUrl = started.baseUrl;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('seedProfiles is idempotent and never overwrites edited profiles on re-run', async () => {
  assert.equal(prisma._state.profiles.length, SOLUPERS_DATA.length);
  const target = prisma._state.profiles.find((p) => p.id === 9);
  assert.ok(target);
  const originalBio = target.bio;
  await prisma.soluperProfile.update({
    where: { id: 9 },
    data: { bio: 'Custom edited bio from portal', name: 'Hariom Edited' },
  });

  const secondRun = await seedProfiles(prisma, SOLUPERS_DATA);
  assert.equal(secondRun.created, 0);
  assert.equal(secondRun.skipped, SOLUPERS_DATA.length);

  const afterTarget = prisma._state.profiles.find((p) => p.id === 9);
  assert.equal(afterTarget.bio, 'Custom edited bio from portal');
  assert.equal(afterTarget.name, 'Hariom Edited');

  // Restore original name/bio cleanly for subsequent tests
  await prisma.soluperProfile.update({
    where: { id: 9 },
    data: { bio: originalBio, name: SOLUPERS_DATA[0].name },
  });
});

test('public GET /api/team and GET /api/team/:id return ordered profiles without internal userId or photoData', async () => {
  const listRes = await fetch(`${baseUrl}/api/team`);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.profiles.length, SOLUPERS_DATA.length);
  assert.equal(listBody.profiles[0].id, 9);
  assert.equal(listBody.profiles[0].userId, undefined);
  assert.equal(listBody.profiles[0].photoData, undefined);

  const detailRes = await fetch(`${baseUrl}/api/team/9`);
  assert.equal(detailRes.status, 200);
  const detailBody = await detailRes.json();
  assert.equal(detailBody.profile.id, 9);
  assert.equal(detailBody.profile.name, 'Hariom Sandve');
  assert.equal(detailBody.profile.userId, undefined);

  const missingRes = await fetch(`${baseUrl}/api/team/999999`);
  assert.equal(missingRes.status, 404);

  const invalidRes = await fetch(`${baseUrl}/api/team/not-a-number`);
  assert.equal(invalidRes.status, 400);
});

test('ADMIN links users to profiles, blocks MEMBER from admin profile endpoints, and logs audits', async () => {
  const memberCookie = await loginAs(baseUrl, 'alice_member', 'AliceStrong!2026');
  const adminCookie = await loginAs(baseUrl, 'profile_admin', 'AdminStrong!2026');

  const blockedList = await fetch(`${baseUrl}/api/admin/profiles`, {
    headers: { Cookie: memberCookie },
  });
  assert.equal(blockedList.status, 403);

  const blockedPatch = await fetch(`${baseUrl}/api/admin/profiles/9`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: memberCookie },
    body: JSON.stringify({ userId: aliceUser.id }),
  });
  assert.equal(blockedPatch.status, 403);

  const linkAliceRes = await fetch(`${baseUrl}/api/admin/profiles/9`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      userId: aliceUser.id,
      featured: true,
      category: 'Business & Strategy',
    }),
  });
  assert.equal(linkAliceRes.status, 200);
  const linkAliceBody = await linkAliceRes.json();
  assert.equal(linkAliceBody.profile.userId, aliceUser.id);
  assert.equal(linkAliceBody.profile.linkedUser.username, 'alice_member');

  // Linking Alice to a second profile fails with 409 conflict
  const conflictRes = await fetch(`${baseUrl}/api/admin/profiles/6`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ userId: aliceUser.id }),
  });
  assert.equal(conflictRes.status, 409);

  // Link Bob to profile 6 cleanly
  const linkBobRes = await fetch(`${baseUrl}/api/admin/profiles/6`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ userId: bobUser.id }),
  });
  assert.equal(linkBobRes.status, 200);
  assert.ok(prisma._state.auditLogs.some((a) => a.action === 'ADMIN_PROFILE_UPDATED'));
});

test('member self-service editing reads session user only, keeps User.displayName independent, and blocks privilege escalation', async () => {
  const unauthRes = await fetch(`${baseUrl}/api/member/profile`);
  assert.equal(unauthRes.status, 401);

  const unlinkedCookie = await loginAs(baseUrl, 'unlinked_member', 'UnlinkedStrong!2026');
  const unlinkedGet = await fetch(`${baseUrl}/api/member/profile`, {
    headers: { Cookie: unlinkedCookie },
  });
  assert.equal(unlinkedGet.status, 200);
  assert.equal((await unlinkedGet.json()).profile, null);

  const unlinkedPatch = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: unlinkedCookie },
    body: JSON.stringify({ bio: 'No profile linked' }),
  });
  assert.equal(unlinkedPatch.status, 404);

  const aliceCookie = await loginAs(baseUrl, 'alice_member', 'AliceStrong!2026');
  const bobProfileBefore = prisma._state.profiles.find((p) => p.id === 6);
  const aliceBefore = prisma._state.profiles.find((p) => p.id === 9);

  // Attempt to target another profile via id/userId in payload -> 403
  const spoofIdRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({ id: 6, bio: 'Tampered Bob' }),
  });
  assert.equal(spoofIdRes.status, 403);
  assert.notEqual(bobProfileBefore.bio, 'Tampered Bob');

  const spoofUserRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({ userId: bobUser.id, name: 'Hijacked' }),
  });
  assert.equal(spoofUserRes.status, 403);

  // Attempt to mutate admin-only fields -> 403 and unchanged
  for (const forbiddenPayload of [
    { role: 'Supreme Leader' },
    { roleGroup: 'Chief Lead' },
    { category: 'Security' },
    { status: 'Past' },
    { featured: false },
  ]) {
    const res = await fetch(`${baseUrl}/api/member/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
      body: JSON.stringify(forbiddenPayload),
    });
    assert.equal(res.status, 403);
  }
  assert.equal(aliceBefore.status, 'Active');

  // Invalid Zod inputs -> 400
  const badSkillRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({ skills: [{ name: 'Go', level: 150 }] }),
  });
  assert.equal(badSkillRes.status, 400);

  const badSocialRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({ social: { github: 'javascript:alert(1)' } }),
  });
  assert.equal(badSocialRes.status, 400);

  const badAchievementRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({
      personalAchievements: [{ title: 'Award', desc: 'Details', image: 'javascript:alert(1)' }],
    }),
  });
  assert.equal(badAchievementRes.status, 400);

  // Valid member profile update persists cleanly & shows up on public GET /api/team/9
  const validPatch = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({
      name: 'Alice Public Profile',
      bio: 'Updated member biography',
      location: 'Pune, India',
      skills: [{ name: 'TypeScript', level: 92 }],
      social: {
        github: 'https://github.com/alice-dev',
        linkedin: 'https://www.linkedin.com/in/alice-dev',
        twitter: '',
      },
      personalAchievements: [
        { title: 'Hackathon Win', desc: 'First prize', image: '' },
        { title: 'Club Feature', desc: 'Community spotlight', image: '/images/hariom-sandve.jpg' },
      ],
    }),
  });
  assert.equal(validPatch.status, 200);
  const patchedBody = await validPatch.json();
  assert.equal(patchedBody.profile.name, 'Alice Public Profile');
  assert.equal(patchedBody.profile.skills[0].level, 92);

  // User.displayName remains strictly independent
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: aliceCookie },
  });
  assert.equal((await meRes.json()).user.displayName, 'Alice Account Name');

  // Public team route reflects saved profile changes
  const publicAfter = await fetch(`${baseUrl}/api/team/9`);
  const publicJson = await publicAfter.json();
  assert.equal(publicJson.profile.name, 'Alice Public Profile');
  assert.equal(publicJson.profile.bio, 'Updated member biography');
  assert.equal(publicJson.profile.personalAchievements.length, 2);
});

test('photo upload checks magic bytes, enforces 500 KB limit only on upload route, and serves publicly from DB', async () => {
  const aliceCookie = await loginAs(baseUrl, 'alice_member', 'AliceStrong!2026');

  // Global JSON route still rejects > 64 KB
  const bigJsonRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({ bio: 'a'.repeat(70 * 1024) }),
  });
  assert.equal(bigJsonRes.status, 413);

  // Spoofed SVG disguised with image/jpeg Content-Type is rejected -> 400
  const spoofedRes = await fetch(`${baseUrl}/api/member/profile/photo`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg', Cookie: aliceCookie },
    body: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
  });
  assert.equal(spoofedRes.status, 400);

  // Over 500 KB PNG -> 413
  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const oversizedPng = Buffer.concat([pngHeader, Buffer.alloc(500 * 1024)]);
  const oversizedRes = await fetch(`${baseUrl}/api/member/profile/photo`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/png', Cookie: aliceCookie },
    body: oversizedPng,
  });
  assert.equal(oversizedRes.status, 413);

  // Valid JPEG/PNG/WebP uploads succeed and serve from public GET /api/team/9/photo
  const validPng = Buffer.concat([pngHeader, Buffer.from([0x00, 0x01, 0x02, 0x03])]);
  const uploadRes = await fetch(`${baseUrl}/api/member/profile/photo`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/png', Cookie: aliceCookie },
    body: validPng,
  });
  assert.equal(uploadRes.status, 200);
  const uploadJson = await uploadRes.json();
  assert.match(uploadJson.profile.image, /^\/api\/team\/9\/photo\?v=\d+$/);

  const serveRes = await fetch(`${baseUrl}${uploadJson.profile.image}`);
  assert.equal(serveRes.status, 200);
  assert.equal(serveRes.headers.get('content-type'), 'image/png');
  assert.equal(serveRes.headers.get('x-content-type-options'), 'nosniff');
  const servedBytes = Buffer.from(await serveRes.arrayBuffer());
  assert.ok(servedBytes.equals(validPng));

  // Verify WebP magic bytes also work
  const webpBytes = Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.from([0x10, 0x00, 0x00, 0x00]),
    Buffer.from('WEBP'),
    Buffer.from('VP8 '),
  ]);
  const webpRes = await fetch(`${baseUrl}/api/member/profile/photo`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/webp', Cookie: aliceCookie },
    body: webpBytes,
  });
  assert.equal(webpRes.status, 200);

  // Verify JPEG magic bytes also work
  const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const jpegRes = await fetch(`${baseUrl}/api/member/profile/photo`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg', Cookie: aliceCookie },
    body: jpegBytes,
  });
  assert.equal(jpegRes.status, 200);
});

test('achievement photos allow uploaded /api/site/media URLs and ADMIN can manage member achievements', async () => {
  const aliceCookie = await loginAs(baseUrl, 'alice_member', 'AliceStrong!2026');
  const adminCookie = await loginAs(baseUrl, 'profile_admin', 'AdminStrong!2026');

  // Traversal / invalid site media URLs are rejected
  for (const badImage of ['/api/site/media/../../etc/passwd', '/api/site/media/a', 'data:image/svg+xml,<svg/>']) {
    const res = await fetch(`${baseUrl}/api/member/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
      body: JSON.stringify({
        personalAchievements: [{ title: 'Award', desc: 'Details', image: badImage }],
      }),
    });
    assert.equal(res.status, 400);
  }

  // Member can save uploaded /api/site/media/<id> URLs on their own achievements
  const memberRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({
      personalAchievements: [
        {
          title: 'SIH Winner',
          desc: 'Built winning solution',
          image: '/api/site/media/cmed1234567890abcd',
        },
      ],
    }),
  });
  assert.equal(memberRes.status, 200);
  const memberJson = await memberRes.json();
  assert.equal(memberJson.profile.personalAchievements[0].image, '/api/site/media/cmed1234567890abcd');

  // ADMIN can update achievements and achievement photos on any team profile
  const adminRes = await fetch(`${baseUrl}/api/admin/profiles/6`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      personalAchievements: [
        {
          title: 'Best Mentor Award',
          desc: 'Mentored 40+ junior developers',
          image: '/api/site/media/cmed_admin_upload_01',
        },
      ],
    }),
  });
  assert.equal(adminRes.status, 200);
  const adminJson = await adminRes.json();
  assert.equal(adminJson.profile.personalAchievements.length, 1);
  assert.equal(
    adminJson.profile.personalAchievements[0].image,
    '/api/site/media/cmed_admin_upload_01',
  );

  // Public GET /api/team/6 reflects admin-saved achievement photo
  const publicRes = await fetch(`${baseUrl}/api/team/6`);
  assert.equal(publicRes.status, 200);
  const publicJson = await publicRes.json();
  assert.equal(publicJson.profile.personalAchievements[0].title, 'Best Mentor Award');
  assert.equal(
    publicJson.profile.personalAchievements[0].image,
    '/api/site/media/cmed_admin_upload_01',
  );
});

test('member can save and update coreCompetencies without leaking into social object', async () => {
  const aliceCookie = await loginAs(baseUrl, 'alice_member', 'AliceStrong!2026');

  const patchRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({
      coreCompetencies: ['System Architecture', 'Cloud DevOps', 'system architecture', 'Leadership'],
    }),
  });
  assert.equal(patchRes.status, 200);
  const patchJson = await patchRes.json();
  assert.deepEqual(patchJson.profile.coreCompetencies, [
    'System Architecture',
    'Cloud DevOps',
    'Leadership',
  ]);
  assert.equal(patchJson.profile.social.coreCompetencies, undefined);

  // Updating social links preserves coreCompetencies
  const socialRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({
      social: { github: 'https://github.com/alice-updated' },
    }),
  });
  assert.equal(socialRes.status, 200);
  const socialJson = await socialRes.json();
  assert.equal(socialJson.profile.social.github, 'https://github.com/alice-updated');
  assert.deepEqual(socialJson.profile.coreCompetencies, [
    'System Architecture',
    'Cloud DevOps',
    'Leadership',
  ]);

  // Public GET /api/team/9 reflects saved coreCompetencies
  const publicRes = await fetch(`${baseUrl}/api/team/9`);
  assert.equal(publicRes.status, 200);
  const publicJson = await publicRes.json();
  assert.deepEqual(publicJson.profile.coreCompetencies, [
    'System Architecture',
    'Cloud DevOps',
    'Leadership',
  ]);
});

test('member can choose Team Section (Jr., Lead, Chief Lead, Past) via teamSection without unlocking raw roleGroup/status', async () => {
  const aliceCookie = await loginAs(baseUrl, 'alice_member', 'AliceStrong!2026');

  // Invalid teamSection value rejected
  const invalidRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({ teamSection: 'Founder' }),
  });
  assert.equal(invalidRes.status, 400);

  // Raw protected fields remain strictly forbidden
  const rawRoleGroupRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({ roleGroup: 'Chief Lead' }),
  });
  assert.equal(rawRoleGroupRes.status, 403);

  // Valid transitions map cleanly to status + roleGroup
  for (const [section, expectedStatus, expectedRoleGroup] of [
    ['Member', 'Active', 'Member'],
    ['Jr.', 'Active', 'Jr.'],
    ['Chief Lead', 'Active', 'Chief Lead'],
    ['Past', 'Past', 'Chief Lead'],
    ['Lead', 'Active', 'Lead'],
  ]) {
    const res = await fetch(`${baseUrl}/api/member/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
      body: JSON.stringify({ teamSection: section }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.profile.status, expectedStatus);
    assert.equal(body.profile.roleGroup, expectedRoleGroup);

    const publicRes = await fetch(`${baseUrl}/api/team/9`);
    assert.equal(publicRes.status, 200);
    const publicBody = await publicRes.json();
    assert.equal(publicBody.profile.status, expectedStatus);
    assert.equal(publicBody.profile.roleGroup, expectedRoleGroup);
  }
});

test('only SUPERADMIN can select one of the 10 Lead roles via leadRole; MEMBER, ADMIN, non-Leads, and invalid roles are rejected', async () => {
  const aliceCookie = await loginAs(baseUrl, 'alice_member', 'AliceStrong!2026');
  const adminCookie = await loginAs(baseUrl, 'profile_admin', 'AdminStrong!2026');
  const superCookie = await loginAs(baseUrl, 'profile_superadmin', 'SuperStrong!2026');

  // Link superadmin to profile #7 (unused by other tests)
  await prisma.soluperProfile.update({
    where: { id: 7 },
    data: { userId: superUser.id },
  });

  // MEMBER blocked with 403
  const memberRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
    body: JSON.stringify({ teamSection: 'Lead', leadRole: 'Technical Lead' }),
  });
  assert.equal(memberRes.status, 403);

  // ADMIN blocked with 403
  const adminRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ teamSection: 'Lead', leadRole: 'Technical Lead' }),
  });
  assert.equal(adminRes.status, 403);

  // Invalid leadRole rejected for SUPERADMIN
  const invalidRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: superCookie },
    body: JSON.stringify({ teamSection: 'Lead', leadRole: 'Supreme Boss' }),
  });
  assert.equal(invalidRes.status, 400);

  // leadRole rejected when not in Lead section
  const nonLeadRes = await fetch(`${baseUrl}/api/member/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: superCookie },
    body: JSON.stringify({ teamSection: 'Jr.', leadRole: 'Technical Lead' }),
  });
  assert.equal(nonLeadRes.status, 400);

  // Valid leadRole updates profile.role for SUPERADMIN in Lead Solupers
  for (const role of [
    'President',
    'Technical Lead',
    'Command Lead',
    'Documentation Lead',
    'Event Lead',
    'Legal Lead',
    'Research Lead',
    'Accountability Lead',
    'Finance Lead',
    'Media Lead',
  ]) {
    const res = await fetch(`${baseUrl}/api/member/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: superCookie },
      body: JSON.stringify({ teamSection: 'Lead', leadRole: role }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.profile.role, role);
    assert.equal(body.profile.roleGroup, 'Lead');
    assert.equal(body.profile.status, 'Active');
  }
});

test('GET /api/team/:id returns linked author published blogs with source/tags without exposing userId', async () => {
  const aliceUser = await prisma.user.findUnique({ where: { username: 'alice_member' }, select: { id: true } });
  prisma._state.blogPosts.push(
    {
      id: 'blog-pub-1',
      title: 'Alice Architecture Notes',
      slug: 'alice-architecture-notes',
      targetSection: 'blogs',
      summary: 'Deep dive on API gateway caching.',
      content: 'Full technical details on Cloudflare and Postgres.',
      coverImageUrl: '/api/site/media/cmed_blog_1',
      sourceName: 'Solupers Tech Journal',
      sourceUrl: 'https://houseofsolupers.com/journal',
      tags: ['Architecture', 'Edge'],
      status: 'PUBLISHED',
      authorUserId: aliceUser.id,
      isDeleted: false,
      publishedAt: new Date('2027-01-01T10:00:00.000Z'),
      createdAt: new Date('2027-01-01T09:50:00.000Z'),
    },
    {
      id: 'blog-draft-1',
      title: 'Alice Secret Draft',
      slug: 'alice-secret-draft',
      targetSection: 'blogs',
      summary: 'Unpublished draft summary.',
      content: 'Should not appear on public team profile.',
      coverImageUrl: null,
      sourceName: null,
      sourceUrl: null,
      tags: [],
      status: 'DRAFT',
      authorUserId: aliceUser.id,
      isDeleted: false,
      publishedAt: null,
      createdAt: new Date('2027-01-01T09:55:00.000Z'),
    },
  );

  const res = await fetch(`${baseUrl}/api/team/9`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal('userId' in body.profile, false);
  assert.ok(Array.isArray(body.profile.blogs));
  assert.equal(body.profile.blogs.length, 1);
  assert.equal(body.profile.blogs[0].title, 'Alice Architecture Notes');
  assert.equal(body.profile.blogs[0].sourceName, 'Solupers Tech Journal');
  assert.equal(body.profile.blogs[0].sourceUrl, 'https://houseofsolupers.com/journal');
  assert.deepEqual(body.profile.blogs[0].tags, ['Architecture', 'Edge']);
});
