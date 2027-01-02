import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe" data-pathname={location.pathname} />;
}

function jsonResponse(status, body) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createCmsRouter(handlers) {
  return vi.fn(async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || 'GET').toUpperCase();
    const key = `${method} ${url}`;
    if (handlers[key]) return handlers[key](url, init);

    if (key === 'GET /api/site/content') return jsonResponse(200, { sections: {} });
    if (key === 'GET /api/posts') return jsonResponse(200, { posts: [] });
    if (key === 'GET /api/team') return jsonResponse(200, { profiles: [] });
    if (key === 'GET /api/mentorship/domains') {
      return jsonResponse(200, { domains: [], projects: [], llmEnabled: false });
    }
    if (key === 'GET /api/mentorship/session') {
      return jsonResponse(200, { sessionId: null, domain: 'All', messages: [] });
    }
    if (key === 'GET /api/member/profile') return jsonResponse(404, { error: 'Not linked' });
    if (key === 'GET /api/admin/profiles') return jsonResponse(200, { profiles: [] });
    if (key === 'GET /api/admin/posts') return jsonResponse(200, { posts: [] });
    if (key === 'GET /api/admin/site-content') {
      return jsonResponse(200, { sectionKeys: [], sections: [], revisions: [], media: [] });
    }
    if (key === 'GET /api/member/posts') return jsonResponse(200, { posts: [] });
    throw new Error(`Unhandled fetch: ${key}`);
  });
}

function renderAt(path, fetchImpl) {
  globalThis.fetch = fetchImpl;
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LocationProbe />
      <App skipLoadingScreen />
    </MemoryRouter>,
  );
}

describe('3-Tier RBAC, Superadmin Governance, Site Content Editing & Member Blogs', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.useRealTimers());

  it('routes SUPERADMIN login to /superadmin, blocks lower roles from /superadmin, and performs revert/restore/allotment', async () => {
    const user = userEvent.setup();
    const superUser = {
      id: 'user-sa1',
      username: 'chief_superadmin',
      displayName: 'Chief Superadmin',
      role: 'SUPERADMIN',
      profileImage: '/images/hariom-sandve.jpg',
    };
    const memberUser = {
      id: 'user-m1',
      username: 'jane_member',
      displayName: 'Jane Member',
      role: 'MEMBER',
      isActive: true,
    };

    const revertMock = vi.fn(() => jsonResponse(200, { section: { sectionKey: 'hero' } }));
    const restoreMock = vi.fn(() => jsonResponse(200, { restored: true }));
    const createMock = vi.fn((_u, init) => {
      const payload = JSON.parse(init.body);
      expect(payload.role).toBe('ADMIN');
      return jsonResponse(201, {
        user: {
          id: 'user-a2',
          username: payload.username,
          displayName: payload.displayName,
          role: 'ADMIN',
          isActive: true,
        },
      });
    });

    const fetchMock = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: superUser, redirectTo: '/superadmin' }),
      'GET /api/superadmin/overview': () =>
        jsonResponse(200, {
          summary: {
            activeSuperAdmins: 1,
            activeAdmins: 1,
            activeMembers: 1,
            unrevertedAdminRevisions: 1,
            deletedItemsTotal: 1,
            auditCount: 3,
          },
        }),
      'GET /api/admin/users': () => jsonResponse(200, { users: [superUser, memberUser] }),
      'POST /api/admin/users': createMock,
      'GET /api/superadmin/revisions': () =>
        jsonResponse(200, {
          revisions: [
            {
              id: 'rev-1',
              sectionKey: 'hero',
              editorRole: 'ADMIN',
              summary: 'Changed Hero Headline',
              revertedAt: null,
              createdAt: '2026-12-30T10:00:00.000Z',
              editor: { username: 'ops_admin', displayName: 'Ops Admin', role: 'ADMIN' },
            },
          ],
        }),
      'POST /api/superadmin/revisions/rev-1/revert': revertMock,
      'GET /api/superadmin/deleted': () =>
        jsonResponse(200, {
          deletedPosts: [
            {
              id: 'post-del-1',
              title: 'Deleted Member Post',
              deletedAt: '2026-12-30T11:00:00.000Z',
              author: { username: 'jane_member' },
              deletedBy: { username: 'jane_member' },
            },
          ],
          deletedSections: [],
          deletedMedia: [],
          removedUsers: [],
        }),
      'POST /api/superadmin/restore': restoreMock,
      'GET /api/superadmin/audit-logs': () =>
        jsonResponse(200, {
          logs: [
            {
              id: 'aud-1',
              action: 'ADMIN_USER_CREATED',
              actorRole: 'ADMIN',
              entityType: 'USER',
              entityId: 'user-m1',
              createdAt: '2026-12-30T09:00:00.000Z',
              actor: { username: 'ops_admin', role: 'ADMIN' },
              target: { username: 'jane_member', role: 'MEMBER' },
              metadata: { allottedByUsername: 'ops_admin', role: 'MEMBER' },
            },
          ],
        }),
      'GET /api/admin/escalations': () => jsonResponse(200, { escalations: [] }),
    });

    renderAt('/admin', fetchMock);

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/superadmin');
    });
    expect(await screen.findByText(/full governance & audit console/i)).toBeInTheDocument();
    const cornerAvatarBtn = screen.getByRole('button', { name: /superadmin portal/i });
    expect(cornerAvatarBtn).toBeInTheDocument();
    expect(cornerAvatarBtn.textContent).not.toMatch(/superadmin/i);
    expect(screen.getByAltText('Chief Superadmin')).toHaveAttribute(
      'src',
      '/images/hariom-sandve.jpg',
    );

    // Superadmin allots ADMIN position
    await user.type(screen.getByPlaceholderText('username'), 'new_lead_admin');
    await user.type(screen.getByPlaceholderText('Full Name'), 'Lead Admin');
    await user.type(screen.getByPlaceholderText(/12\+ chars/i), 'LeadAdmin!Pass99');
    await user.selectOptions(screen.getByLabelText(/allot account role/i), 'ADMIN');
    await user.click(screen.getByRole('button', { name: /allot account/i }));

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Allotted ADMIN position to "@new_lead_admin"/i)).toBeInTheDocument();

    // Superadmin reverts an ADMIN edit
    await user.click(screen.getByRole('button', { name: /admin edits & revert/i }));
    await user.click(await screen.findByRole('button', { name: /revert change/i }));
    expect(revertMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Reverted change "Changed Hero Headline"/i)).toBeInTheDocument();

    // Superadmin retrieves deleted member blog post
    await user.click(screen.getByRole('button', { name: /deleted data vault/i }));
    expect(await screen.findByText(/Deleted Member Post/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retrieve/i }));
    expect(restoreMock).toHaveBeenCalledTimes(1);

    // Superadmin inspects audit log showing which ADMIN allotted which MEMBER
    await user.click(screen.getByRole('button', { name: /audit trail/i }));
    expect(await screen.findByText(/ADMIN_USER_CREATED/i)).toBeInTheDocument();
    expect(screen.getByText(/Actor: @ops_admin \(ADMIN\) -> Target: @jane_member \(MEMBER\)/i)).toBeInTheDocument();
  });

  it('redirects ADMIN away from /superadmin, restricts provisioning to MEMBER only, and edits Hero content live', async () => {
    const user = userEvent.setup();
    const adminUser = {
      id: 'user-a1',
      username: 'hariom',
      displayName: 'Hariom',
      role: 'ADMIN',
    };

    let savedHero = null;
    const fetchMock = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/admin/dashboard': () =>
        jsonResponse(200, {
          viewer: adminUser,
          summary: { totalUsers: 1, activeAdmins: 1, activeMembers: 0, activeSessions: 1, openEscalations: 0 },
        }),
      'GET /api/admin/users': () => jsonResponse(200, { users: [{ ...adminUser, isActive: true }] }),
      'GET /api/admin/escalations': () => jsonResponse(200, { escalations: [] }),
      'GET /api/site/content': () =>
        jsonResponse(200, {
          sections: savedHero ? { hero: { sectionKey: 'hero', data: savedHero } } : {},
        }),
      'PUT /api/admin/site-content/hero': (_u, init) => {
        const body = JSON.parse(init.body);
        savedHero = body.data;
        return jsonResponse(200, { section: { sectionKey: 'hero', data: savedHero }, revision: { id: 'r1' } });
      },
    });

    renderAt('/superadmin', fetchMock);

    await waitFor(
      () => {
        expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/admin');
      },
      { timeout: 3000 },
    );
    expect(screen.getByAltText('Hariom Sandve')).toHaveAttribute(
      'src',
      '/images/hariom-sandve.jpg',
    );

    // Provision role dropdown in /admin only contains MEMBER
    const roleSelect = await screen.findByLabelText(/provision account role/i);
    const options = Array.from(roleSelect.querySelectorAll('option')).map((o) => o.value);
    expect(options).toEqual(['MEMBER']);

    // Edit Hero Line 1 & Save
    const line1Input = screen.getByDisplayValue('SOLVE FUTURE');
    await user.clear(line1Input);
    await user.type(line1Input, 'BUILD FUTURE');
    await user.click(screen.getByRole('button', { name: /save section/i }));

    expect(await screen.findByText(/Saved Solupers Portfolio section "hero"/i)).toBeInTheDocument();

    // Navigate to Solupers Portfolio (/about) and verify live updated headline renders
    await user.click(screen.getByRole('button', { name: /^Home$/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/about');
    });
    expect(await screen.findByText('BUILD FUTURE')).toBeInTheDocument();
  });

  it('allows MEMBER to draft/share/soft-delete public blogs and renders published blogs on starting page', async () => {
    const user = userEvent.setup();
    const memberUser = {
      id: 'user-m1',
      username: 'jane_member',
      displayName: 'Jane Member',
      role: 'MEMBER',
    };

    const myPosts = [];
    const fetchMock = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/member/dashboard': () =>
        jsonResponse(200, { profile: memberUser, clubProjects: [], domains: [], myEscalations: [] }),
      'GET /api/member/posts': () => jsonResponse(200, { posts: [...myPosts] }),
      'POST /api/member/posts': (_u, init) => {
        const body = JSON.parse(init.body);
        const created = {
          id: 'post-1',
          ...body,
          author: memberUser,
        };
        myPosts.push(created);
        return jsonResponse(201, { post: created });
      },
      'DELETE /api/member/posts/post-1': () => {
        myPosts.splice(0, myPosts.length);
        return jsonResponse(200, { post: { id: 'post-1', isDeleted: true } });
      },
      'GET /api/posts': () =>
        jsonResponse(200, {
          posts: [
            {
              id: 'pub-1',
              title: 'Edge Computing with Solupers',
              slug: 'edge-computing-solupers',
              targetSection: 'blogs',
              summary: 'How we deploy resilient systems cleanly.',
              content: 'Full technical breakdown paragraph.',
              status: 'PUBLISHED',
              isDeleted: false,
              publishedAt: '2026-12-30T10:00:00.000Z',
              author: { displayName: 'Jane Member', username: 'jane_member' },
            },
          ],
        }),
    });

    renderAt('/member', fetchMock);
    expect(await screen.findByText(/Public Blogs & Starting-Page Content/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/blog post title/i), 'My Soluper Architecture Note');
    await user.type(screen.getByLabelText(/blog post summary/i), 'Quick architecture overview.');
    await user.type(screen.getByLabelText(/blog source name/i), 'Solupers Lab');
    await user.type(screen.getByLabelText(/blog source url/i), 'https://houseofsolupers.com/lab');
    await user.type(screen.getByLabelText(/blog tags/i), 'Postgres, RBAC');
    await user.type(screen.getByLabelText(/blog post content/i), 'Detailed engineering notes inside.');
    await user.click(screen.getByRole('button', { name: /publish to main site/i }));

    expect(await screen.findByText(/Published directly to the main site/i)).toBeInTheDocument();
    expect(await screen.findByText('My Soluper Architecture Note')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Delete post My Soluper Architecture Note/i }));
    expect(await screen.findByText(/Deleted "My Soluper Architecture Note"/i)).toBeInTheDocument();

    // Verify published post displays on Starting Public Page (/)
    renderAt('/', fetchMock);
    expect(await screen.findByText('Edge Computing with Solupers')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /read full post/i }));
    expect(screen.getByText('Full technical breakdown paragraph.')).toBeInTheDocument();
  });

  it('allows SUPERADMIN to edit and save their linked team profile from Edit Profile tab', async () => {
    const user = userEvent.setup();
    const superUser = {
      id: 'user-sa-parth',
      username: 'tech_lead',
      displayName: 'Parth Chaudhari',
      role: 'SUPERADMIN',
    };
    let linkedProfile = {
      id: 14,
      orderIndex: 13,
      userId: 'user-sa-parth',
      name: 'Parth Chaudhari',
      role: 'Technical Lead',
      category: 'Full Stack',
      status: 'Active',
      roleGroup: 'Lead',
      image: '/images/parth.jpg',
      bio: 'Original bio',
      location: 'Pune',
      joined: '2025',
      commits: 100,
      projects: 5,
      skills: [{ name: 'React', level: 90 }],
      social: { github: 'https://github.com/parth-dev55', linkedin: '', twitter: '' },
      gradient: 'from-amber-500 to-orange-600',
      featured: true,
      personalAchievements: [],
    };

    const patchMock = vi.fn((_u, init) => {
      const body = JSON.parse(init.body);
      linkedProfile = { ...linkedProfile, ...body };
      return jsonResponse(200, { profile: linkedProfile });
    });

    const fetchMock = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: superUser, redirectTo: '/superadmin' }),
      'GET /api/superadmin/overview': () =>
        jsonResponse(200, {
          summary: {
            activeSuperAdmins: 3,
            activeAdmins: 0,
            activeMembers: 5,
            unrevertedAdminRevisions: 0,
            deletedItemsTotal: 0,
            auditCount: 1,
          },
        }),
      'GET /api/admin/users': () => jsonResponse(200, { users: [superUser] }),
      'GET /api/superadmin/revisions': () => jsonResponse(200, { revisions: [] }),
      'GET /api/superadmin/audit-logs': () => jsonResponse(200, { logs: [] }),
      'GET /api/superadmin/deleted': () =>
        jsonResponse(200, {
          deletedPosts: [],
          deletedSections: [],
          deletedMedia: [],
          removedUsers: [],
        }),
      'GET /api/admin/escalations': () => jsonResponse(200, { escalations: [] }),
      'GET /api/member/profile': () => jsonResponse(200, { profile: linkedProfile }),
      'PATCH /api/member/profile': patchMock,
    });

    renderAt('/superadmin', fetchMock);
    expect(await screen.findByText(/full governance & audit console/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /edit profile/i }));

    expect(await screen.findByText(/Profile #14/i)).toBeInTheDocument();
    const bioInput = screen.getByDisplayValue('Original bio');
    await user.clear(bioInput);
    await user.type(bioInput, 'Updated superadmin bio');

    await user.click(screen.getByRole('button', { name: /^save profile$/i }));

    await waitFor(() => {
      expect(patchMock).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText(/Profile changes saved and published to the team pages/i),
    ).toBeInTheDocument();
    expect(linkedProfile.bio).toBe('Updated superadmin bio');
  });

  it('prevents one SUPERADMIN from resetting another SUPERADMIN password in SuperAdminDashboard', async () => {
    const selfSuperUser = {
      id: 'user-sa-self',
      username: 'hariom_sa',
      displayName: 'Hariom Sandve',
      role: 'SUPERADMIN',
      isActive: true,
    };
    const peerSuperUser = {
      id: 'user-sa-peer',
      username: 'parth_sa',
      displayName: 'Parth Chaudhari',
      role: 'SUPERADMIN',
      isActive: true,
    };
    const memberUser = {
      id: 'user-m1',
      username: 'member_one',
      displayName: 'Member One',
      role: 'MEMBER',
      isActive: true,
    };

    const fetchMock = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: selfSuperUser, redirectTo: '/superadmin' }),
      'GET /api/superadmin/overview': () =>
        jsonResponse(200, {
          summary: {
            activeSuperAdmins: 2,
            activeAdmins: 0,
            activeMembers: 1,
            unrevertedAdminRevisions: 0,
            deletedItemsTotal: 0,
            auditCount: 0,
          },
        }),
      'GET /api/admin/users': () =>
        jsonResponse(200, { users: [selfSuperUser, peerSuperUser, memberUser] }),
      'GET /api/superadmin/revisions': () => jsonResponse(200, { revisions: [] }),
      'GET /api/superadmin/audit-logs': () => jsonResponse(200, { logs: [] }),
      'GET /api/superadmin/deleted': () =>
        jsonResponse(200, {
          deletedPosts: [],
          deletedSections: [],
          deletedMedia: [],
          removedUsers: [],
        }),
      'GET /api/admin/escalations': () => jsonResponse(200, { escalations: [] }),
    });

    renderAt('/superadmin', fetchMock);
    expect(await screen.findByText(/full governance & audit console/i)).toBeInTheDocument();

    const peerBadge = await screen.findByText('@parth_sa');
    const peerRow = peerBadge.closest('.flex.flex-col');
    const selfRow = screen.getByText('@hariom_sa').closest('.flex.flex-col');
    const memberRow = screen.getByText('@member_one').closest('.flex.flex-col');

    expect(within(peerRow).getByRole('button', { name: /reset/i })).toBeDisabled();
    expect(within(selfRow).getByRole('button', { name: /reset/i })).toBeEnabled();
    expect(within(memberRow).getByRole('button', { name: /reset/i })).toBeEnabled();
  });

  it('shows main-page + upload blog button strictly after login for MEMBER, ADMIN, and SUPERADMIN and publishes directly', async () => {
    const user = userEvent.setup();
    const publishedList = [];

    // 1. Logged-out visitor on / must NOT see + Upload Blog button
    const anonRouter = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Unauthorized' }),
      'GET /api/posts': () => jsonResponse(200, { posts: publishedList }),
    });
    const anonView = renderAt('/', anonRouter);
    expect(await screen.findByText(/Soluper.*Blogs/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /upload blog/i })).not.toBeInTheDocument();
    anonView.unmount();

    // 2. Signed-in MEMBER sees + button, opens composer modal, and publishes directly with source + tags
    const memberUser = {
      id: 'user-m1',
      username: 'jane_member',
      displayName: 'Jane Member',
      role: 'MEMBER',
    };
    const memberRouter = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/posts': () => jsonResponse(200, { posts: [...publishedList] }),
      'POST /api/member/posts': (_u, init) => {
        const body = JSON.parse(init.body);
        const created = {
          id: 'post-direct-1',
          slug: 'edge-cache-patterns',
          ...body,
          publishedAt: '2027-01-01T12:00:00.000Z',
          author: memberUser,
        };
        publishedList.unshift(created);
        return jsonResponse(201, { post: created });
      },
    });
    const memberView = renderAt('/', memberRouter);
    const plusBtn = await screen.findByRole('button', { name: /upload blog/i });
    await user.click(plusBtn);

    const dialog = await screen.findByRole('dialog', { name: /upload blog/i });
    await user.type(within(dialog).getByLabelText(/blog post title/i), 'Edge Cache Patterns');
    await user.type(
      within(dialog).getByLabelText(/blog post summary/i),
      'Practical caching design for React and Express.',
    );
    await user.type(within(dialog).getByLabelText(/blog source name/i), 'Cloudflare Blog');
    await user.type(
      within(dialog).getByLabelText(/blog source url/i),
      'https://blog.cloudflare.com',
    );
    await user.type(within(dialog).getByLabelText(/blog tags/i), 'Edge, Caching');
    await user.type(
      within(dialog).getByLabelText(/blog post content/i),
      'Full technical breakdown for Solupers engineers.',
    );
    await user.click(within(dialog).getByRole('button', { name: /publish to main site/i }));

    expect(await screen.findByText('Edge Cache Patterns')).toBeInTheDocument();
    const sourceLink = screen.getByRole('link', { name: /cloudflare blog/i });
    expect(sourceLink).toHaveAttribute('href', 'https://blog.cloudflare.com');
    expect(screen.getByText('#Edge')).toBeInTheDocument();
    memberView.unmount();

    // 3. ADMIN and SUPERADMIN also see + Upload Blog button on main page
    for (const role of ['ADMIN', 'SUPERADMIN']) {
      const roleUser = {
        id: `u-${role}`,
        username: `${role.toLowerCase()}_u`,
        displayName: role,
        role,
      };
      const router = createCmsRouter({
        'GET /api/auth/me': () => jsonResponse(200, { user: roleUser }),
        'GET /api/posts': () => jsonResponse(200, { posts: [...publishedList] }),
      });
      const v = renderAt('/', router);
      expect(await screen.findByRole('button', { name: /upload blog/i })).toBeInTheDocument();
      v.unmount();
    }
  });

  it('keeps main hero visible and aligns up to 3 compact blog cards in a corner section with pagination and reader modal', async () => {
    const user = userEvent.setup();
    const fourPosts = [1, 2, 3, 4].map((num) => ({
      id: `post-compact-${num}`,
      slug: `compact-post-${num}`,
      targetSection: 'blogs',
      title: `Compact Dispatch ${num}`,
      summary: `Short summary for dispatch ${num}.`,
      content: `Full detailed article content for dispatch ${num}.`,
      sourceName: `Source ${num}`,
      sourceUrl: `https://example.com/${num}`,
      tags: [`Tag${num}`],
      status: 'PUBLISHED',
      isDeleted: false,
      publishedAt: `2027-01-0${num}T10:00:00.000Z`,
      author: { displayName: `Author ${num}`, username: `author_${num}` },
    }));

    const router = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Unauthorized' }),
      'GET /api/posts': () => jsonResponse(200, { posts: fourPosts }),
    });

    renderAt('/', router);

    // Hero stays visible rather than being replaced by giant full-width cards
    const portfolioBtn = await screen.findByRole('button', { name: /solupers portfolio/i });
    expect(portfolioBtn).toBeInTheDocument();

    // Compact corner section is positioned at the top-left (before hero, justify-start) with 3 cards in 1 row
    const cornerSection = await screen.findByRole('region', { name: /latest blogs/i });
    expect(cornerSection.parentElement).toHaveClass('justify-start');
    expect(
      Boolean(cornerSection.compareDocumentPosition(portfolioBtn) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);
    expect(within(cornerSection).getByText('Compact Dispatch 1')).toBeInTheDocument();
    expect(within(cornerSection).getByText('Compact Dispatch 2')).toBeInTheDocument();
    expect(within(cornerSection).getByText('Compact Dispatch 3')).toBeInTheDocument();
    expect(within(cornerSection).queryByText('Compact Dispatch 4')).not.toBeInTheDocument();

    // Clicking Next advances to page 2 showing the 4th card
    await user.click(within(cornerSection).getByRole('button', { name: /next blogs/i }));
    expect(within(cornerSection).getByText('Compact Dispatch 4')).toBeInTheDocument();
    expect(within(cornerSection).queryByText('Compact Dispatch 1')).not.toBeInTheDocument();

    // Clicking Read Full Post navigates to a dedicated full blog page (/blogs/:slug)
    await user.click(within(cornerSection).getByRole('button', { name: /read full post/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute(
        'data-pathname',
        '/blogs/compact-post-4',
      );
    });
    expect(await screen.findByRole('heading', { name: 'Compact Dispatch 4' })).toBeInTheDocument();
    expect(screen.getByText('Full detailed article content for dispatch 4.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /source 4/i })).toHaveAttribute(
      'href',
      'https://example.com/4',
    );
    expect(screen.getByText('#Tag4')).toBeInTheDocument();

    // Clicking Back returns cleanly to the main starting page (/)
    await user.click(screen.getByRole('button', { name: /back/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/');
    });
  });

  it('loads a dedicated blog page directly by slug via GET /api/posts/:slug', async () => {
    const directPost = {
      id: 'post-direct-slug',
      slug: 'direct-visit-dispatch',
      targetSection: 'blogs',
      title: 'Direct Link Dispatch',
      summary: 'Loaded directly by URL slug.',
      content: 'Paragraph one of direct link article.\n\nParagraph two with deeper details.',
      coverImageUrl: '/api/site/media/test-cover-1',
      sourceName: 'Solupers Docs',
      sourceUrl: 'https://houseofsolupers.com/docs',
      tags: ['Architecture', 'DeepDive'],
      status: 'PUBLISHED',
      isDeleted: false,
      publishedAt: '2027-01-02T10:00:00.000Z',
      author: { displayName: 'Hariom Sandve', username: 'hariom' },
    };

    const router = createCmsRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Unauthorized' }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
      'GET /api/posts/direct-visit-dispatch': () => jsonResponse(200, { post: directPost }),
    });

    renderAt('/blogs/direct-visit-dispatch', router);

    expect(await screen.findByRole('heading', { name: 'Direct Link Dispatch' })).toBeInTheDocument();
    expect(screen.getByText(/Paragraph one of direct link article/i)).toBeInTheDocument();
    expect(screen.getByText(/Paragraph two with deeper details/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /solupers docs/i })).toHaveAttribute(
      'href',
      'https://houseofsolupers.com/docs',
    );
    expect(screen.getByText('#DeepDive')).toBeInTheDocument();
  });
});
