import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { SOLUPERS_DATA } from '../features/team/data/solupersData';
import { computeResizedDimensions, prepareProfilePhoto } from '../shared/utils/imageUpload';

function jsonResponse(status, body) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createProfileFetchRouter(handlers) {
  return vi.fn(async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || 'GET').toUpperCase();
    const key = `${method} ${url}`;

    if (handlers[key]) {
      return handlers[key](url, init);
    }
    if (url === '/api/mentorship/domains') {
      return jsonResponse(200, { domains: [], projects: [], llmEnabled: false });
    }
    if (url === '/api/mentorship/session') {
      return jsonResponse(200, { sessionId: null, domain: 'All', messages: [], updatedAt: null });
    }
    if (url === '/api/team') {
      return jsonResponse(200, { profiles: SOLUPERS_DATA });
    }
    throw new Error(`Unhandled fetch in profileEditing test: ${key}`);
  });
}

function renderAt(initialPath, fetchImpl) {
  globalThis.fetch = fetchImpl;
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <App skipLoadingScreen />
    </MemoryRouter>,
  );
}

describe('Self-Service Member Profile Editing & Public Team API', () => {
  const memberUser = {
    id: 'usr-member-1',
    username: 'hariom',
    displayName: 'Hariom Account',
    role: 'MEMBER',
  };

  const adminUser = {
    id: 'usr-admin-1',
    username: 'club_admin',
    displayName: 'Club Admin',
    role: 'ADMIN',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('computes 800px max dimensions preserving aspect ratio and rejects non-image files', async () => {
    expect(computeResizedDimensions(1600, 1200, 800)).toEqual({ width: 800, height: 600 });
    expect(computeResizedDimensions(400, 300, 800)).toEqual({ width: 400, height: 300 });

    const textFile = new File(['not-an-image'], 'evil.svg', { type: 'image/svg+xml' });
    await expect(prepareProfilePhoto(textFile)).rejects.toThrow(/JPEG, PNG, or WebP/i);
  });

  it('shows unlinked notice cleanly when MEMBER account has no linked SoluperProfile', async () => {
    const fetchMock = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/member/dashboard': () =>
        jsonResponse(200, {
          profile: memberUser,
          clubProjects: [],
          domains: [],
          myEscalations: [],
        }),
      'GET /api/member/profile': () => jsonResponse(200, { profile: null }),
    });

    renderAt('/member', fetchMock);

    await screen.findByText(/no public team profile is linked to your account yet/i, {}, { timeout: 4000 });
  });

  it('allows linked MEMBER to add/remove skills, preview/upload photo, save edits, and surface errors', async () => {
    const user = userEvent.setup();
    let storedProfile = {
      ...SOLUPERS_DATA[0],
      social: { github: 'https://github.com/hariomsandve', linkedin: 'https://linkedin.com/in/hariomsandve', twitter: '#' },
    };

    const origGetContext = HTMLCanvasElement.prototype.getContext;
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.getContext = function mockGetContext() {
      if (!this.isConnected) {
        return { drawImage: vi.fn() };
      }
      return null;
    };
    HTMLCanvasElement.prototype.toBlob = function mockToBlob(cb, mime) {
      cb(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: mime || 'image/jpeg' }));
    };

    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview-800');
    URL.revokeObjectURL = vi.fn();

    const OrigImage = globalThis.Image;
    globalThis.Image = class MockImage {
      constructor() {
        this.naturalWidth = 1600;
        this.naturalHeight = 800;
      }
      set src(_val) {
        setTimeout(() => this.onload?.(), 0);
      }
    };

    try {
      const fetchMock = createProfileFetchRouter({
        'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
        'GET /api/member/dashboard': () =>
          jsonResponse(200, {
            profile: memberUser,
            clubProjects: [],
            domains: [],
            myEscalations: [],
          }),
        'GET /api/member/profile': () => jsonResponse(200, { profile: storedProfile }),
        'POST /api/member/profile/photo': async () => {
          storedProfile = { ...storedProfile, image: '/api/team/9/photo?v=12345' };
          return jsonResponse(200, { profile: storedProfile });
        },
        'PATCH /api/member/profile': async (_url, init) => {
          const body = JSON.parse(init.body);
          if (body.social?.github === 'ftp://invalid') {
            return jsonResponse(400, { error: 'Social links must use a valid http:// or https:// URL.' });
          }
          const sectionUpdate =
            body.teamSection === 'Past'
              ? { status: 'Past' }
              : body.teamSection
                ? { status: 'Active', roleGroup: body.teamSection }
                : {};
          const roleUpdate = body.leadRole ? { role: body.leadRole } : {};
          storedProfile = { ...storedProfile, ...body, ...sectionUpdate, ...roleUpdate };
          return jsonResponse(200, { profile: storedProfile });
        },
        'GET /api/team': () => jsonResponse(200, { profiles: [storedProfile, ...SOLUPERS_DATA.slice(1)] }),
      });

      renderAt('/member', fetchMock);

      const nameInput = await screen.findByLabelText(/public name/i, {}, { timeout: 4000 });
      expect(nameInput).toHaveValue('Hariom Sandve');

      // Select photo -> canvas resize -> preview rendered
      const fileInput = screen.getByLabelText(/profile photo/i);
      const jpegFile = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'avatar.jpg', {
        type: 'image/jpeg',
      });
      await user.upload(fileInput, jpegFile);

      await screen.findByText(/preview ready: 800×400px/i);
      const previewImg = screen.getByAltText(/preview/i);
      expect(previewImg).toHaveAttribute('src', 'blob:mock-preview-800');

      // Add a skill and remove the first existing skill
      await user.click(screen.getByRole('button', { name: /add skill/i }));
      const newSkillName = screen.getByLabelText(/skill name 5/i);
      await user.type(newSkillName, 'Rust');
      await user.click(screen.getByRole('button', { name: /remove skill 1/i }));

      // Add and remove a core competency
      const competencyInput = screen.getByLabelText(/add core competency/i);
      await user.type(competencyInput, 'Cloud DevOps');
      await user.click(screen.getByRole('button', { name: /add competency/i }));
      await user.click(screen.getByRole('button', { name: /remove core competency agile/i }));

      // Change Team Section dropdown: MEMBER cannot see Lead Role dropdown even when Lead is selected
      const teamSectionSelect = screen.getByLabelText(/team section/i);
      await user.selectOptions(teamSectionSelect, 'Member');
      expect(teamSectionSelect).toHaveValue('Member');
      expect(screen.queryByLabelText(/lead role/i)).not.toBeInTheDocument();
      await user.selectOptions(teamSectionSelect, 'Lead');
      expect(screen.queryByLabelText(/lead role/i)).not.toBeInTheDocument();
      await user.selectOptions(teamSectionSelect, 'Chief Lead');
      expect(screen.queryByLabelText(/lead role/i)).not.toBeInTheDocument();

      // Error message displays when backend rejects invalid link
      const githubInput = screen.getByLabelText(/github url/i);
      await user.clear(githubInput);
      await user.type(githubInput, 'ftp://invalid');
      await user.click(screen.getByRole('button', { name: /save profile/i }));

      await screen.findByText(/social links must use a valid http:\/\/ or https:\/\/ url/i);

      // Fix GitHub link and save successfully
      await user.clear(githubInput);
      await user.type(githubInput, 'https://github.com/hariom-updated');
      await user.clear(nameInput);
      await user.type(nameInput, 'Hariom Updated');
      await user.click(screen.getByRole('button', { name: /save profile/i }));

      await screen.findByText(/profile changes saved and published/i);
      expect(storedProfile.name).toBe('Hariom Updated');
      expect(storedProfile.skills.some((s) => s.name === 'Rust')).toBe(true);
      expect(storedProfile.coreCompetencies).toContain('Cloud DevOps');
      expect(storedProfile.coreCompetencies).not.toContain('Agile');
      expect(storedProfile.status).toBe('Active');
      expect(storedProfile.roleGroup).toBe('Chief Lead');
    } finally {
      HTMLCanvasElement.prototype.getContext = origGetContext;
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      globalThis.Image = OrigImage;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  }, 15000);

  it('allows ADMIN to link a user account to a profile and update admin-only fields', async () => {
    const user = userEvent.setup();
    let adminProfiles = [
      { ...SOLUPERS_DATA[0], userId: null, linkedUser: null },
    ];

    const fetchMock = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/admin/dashboard': () =>
        jsonResponse(200, {
          summary: { totalUsers: 2, activeAdmins: 1, activeMembers: 1, activeSessions: 1, openEscalations: 0 },
        }),
      'GET /api/admin/users': () =>
        jsonResponse(200, { users: [adminUser, memberUser] }),
      'GET /api/admin/escalations': () => jsonResponse(200, { escalations: [] }),
      'GET /api/admin/profiles': () => jsonResponse(200, { profiles: adminProfiles }),
      'PATCH /api/admin/profiles/9': async (_url, init) => {
        const body = JSON.parse(init.body);
        adminProfiles = [
          {
            ...adminProfiles[0],
            ...body,
            linkedUser: body.userId ? memberUser : null,
          },
        ];
        return jsonResponse(200, { profile: adminProfiles[0] });
      },
    });

    renderAt('/admin', fetchMock);

    const accountSelect = await screen.findByLabelText(/linked account for hariom sandve/i, {}, { timeout: 4000 });
    await user.selectOptions(accountSelect, memberUser.id);

    const statusSelect = screen.getByLabelText(/status for hariom sandve/i);
    await user.selectOptions(statusSelect, 'Past');

    // Switching Role Group to Lead reveals the 10-role Lead Role dropdown
    const roleGroupSelect = screen.getByLabelText(/role group for hariom sandve/i);
    await user.selectOptions(roleGroupSelect, 'Lead');
    const leadRoleSelect = screen.getByLabelText(/lead role for hariom sandve/i);
    await user.selectOptions(leadRoleSelect, 'Technical Lead');
    expect(leadRoleSelect).toHaveValue('Technical Lead');

    const saveButtons = screen.getAllByRole('button', { name: /^save$/i });
    await user.click(saveButtons[0]);

    await screen.findByText(/updated profile #9/i);
    await screen.findByText(/linked to @hariom/i);
    expect(adminProfiles[0].role).toBe('Technical Lead');
    expect(adminProfiles[0].roleGroup).toBe('Lead');
  });

  it('falls back cleanly when older backend rejects roleGroup "Member" and still lists profile under Members', async () => {
    const user = userEvent.setup();
    let adminProfiles = [
      { ...SOLUPERS_DATA[0], userId: null, linkedUser: null },
    ];
    let seenRoleGroups = [];

    const fetchMock = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/admin/dashboard': () =>
        jsonResponse(200, {
          summary: { totalUsers: 2, activeAdmins: 1, activeMembers: 1, activeSessions: 1, openEscalations: 0 },
        }),
      'GET /api/admin/users': () =>
        jsonResponse(200, { users: [adminUser, memberUser] }),
      'GET /api/admin/escalations': () => jsonResponse(200, { escalations: [] }),
      'GET /api/admin/profiles': () => jsonResponse(200, { profiles: adminProfiles }),
      'PATCH /api/admin/profiles/9': async (_url, init) => {
        const body = JSON.parse(init.body);
        seenRoleGroups.push(body.roleGroup);
        if (body.roleGroup === 'Member') {
          return jsonResponse(400, {
            error: 'Invalid option: expected one of "Chief Lead"|"Lead"|"Jr."',
          });
        }
        adminProfiles = [{ ...adminProfiles[0], ...body }];
        return jsonResponse(200, { profile: adminProfiles[0] });
      },
      'GET /api/team': () => jsonResponse(200, { profiles: adminProfiles }),
    });

    const { unmount } = renderAt('/admin', fetchMock);
    const roleGroupSelect = await screen.findByLabelText(/role group for hariom sandve/i, {}, { timeout: 4000 });
    await user.selectOptions(roleGroupSelect, 'Member');
    await user.click(screen.getAllByRole('button', { name: /^save$/i })[0]);

    await screen.findByText(/updated profile #9.*as member/i);
    expect(seenRoleGroups).toEqual(['Member', null]);
    expect(adminProfiles[0].roleGroup).toBeNull();
    expect(roleGroupSelect).toHaveValue('Member');
    unmount();

    // Verify TeamPage shows Active profile with roleGroup=null under Members tab
    renderAt('/team', fetchMock);
    await user.click(await screen.findByRole('button', { name: /^members$/i }, { timeout: 4000 }));
    await screen.findByText('Hariom Sandve');
  }, 15000);

  it('loads public /team and /team/:id from API with achievement image placeholder and falls back to static data when waking up', async () => {
    const editedProfiles = SOLUPERS_DATA.map((p) =>
      p.id === 9
        ? {
            ...p,
            name: 'Hariom Live API',
            personalAchievements: [
              { title: 'Text Only Honor', desc: 'Recognized nationally', image: '' },
            ],
          }
        : p,
    );

    const liveFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
      'GET /api/team': () => jsonResponse(200, { profiles: editedProfiles }),
      'GET /api/team/9': () => jsonResponse(200, { profile: editedProfiles[0] }),
    });

    renderAt('/team/9', liveFetch);
    await screen.findByText('Hariom Live API', {}, { timeout: 4000 });

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /achievements/i }));
    await screen.findByText('Text Only Honor');
    await screen.findByText(/achievement highlight/i);

    // Fallback when API rejects (backend waking up)
    const wakingFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
      'GET /api/team': () => Promise.reject(new Error('503 waking up')),
    });
    renderAt('/team', wakingFetch);
    await waitFor(() => {
      expect(screen.getByText('Sammed Chaugule')).toBeInTheDocument();
    });
  });

  it('allows ADMIN on /team/:id to add an achievement photo, save inline, and open full-size lightbox', async () => {
    const user = userEvent.setup();
    let storedProfile = {
      ...SOLUPERS_DATA[0],
      personalAchievements: [],
    };

    const origGetContext = HTMLCanvasElement.prototype.getContext;
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.getContext = function mockGetContext() {
      if (!this.isConnected) {
        return { drawImage: vi.fn() };
      }
      return null;
    };
    HTMLCanvasElement.prototype.toBlob = function mockToBlob(cb, mime) {
      cb(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: mime || 'image/jpeg' }));
    };

    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-ach-preview');
    URL.revokeObjectURL = vi.fn();

    const OrigImage = globalThis.Image;
    globalThis.Image = class MockImage {
      constructor() {
        this.naturalWidth = 2400;
        this.naturalHeight = 1200;
      }
      set src(_val) {
        setTimeout(() => this.onload?.(), 0);
      }
    };

    try {
      const fetchMock = createProfileFetchRouter({
        'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
        'GET /api/member/profile': () => jsonResponse(200, { profile: null }),
        'GET /api/team': () => jsonResponse(200, { profiles: [storedProfile, ...SOLUPERS_DATA.slice(1)] }),
        'GET /api/team/9': () => jsonResponse(200, { profile: storedProfile }),
        'POST /api/site/media': () =>
          jsonResponse(201, {
            media: {
              id: 'cmed_ach_001',
              filename: 'trophy.jpg',
              mimeType: 'image/jpeg',
              url: '/api/site/media/cmed_ach_001',
            },
          }),
        'PATCH /api/admin/profiles/9': async (_url, init) => {
          const body = JSON.parse(init.body);
          storedProfile = { ...storedProfile, ...body };
          return jsonResponse(200, { profile: storedProfile });
        },
      });

      renderAt('/team/9', fetchMock);
      await screen.findByText('Hariom Sandve', {}, { timeout: 4000 });

      await user.click(screen.getByRole('button', { name: /achievements/i }));
      await screen.findByText(/add first achievement photo/i);

      await user.click(screen.getByRole('button', { name: /add first achievement photo/i }));

      const titleInput = await screen.findByLabelText(/achievement title 1/i);
      const descInput = screen.getByLabelText(/achievement description 1/i);
      await user.type(titleInput, 'National Hackathon Trophy');
      await user.type(descInput, 'Secured 1st place among 200 teams');

      const uploadInput = screen.getByLabelText(/upload photo for achievement 1/i);
      const photoFile = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'trophy.jpg', {
        type: 'image/jpeg',
      });
      await user.upload(uploadInput, photoFile);

      const expectedUploadedUrl = `${window.location.origin}/api/site/media/cmed_ach_001`;
      await waitFor(() => {
        expect(screen.getByLabelText(/achievement image 1/i)).toHaveValue(expectedUploadedUrl);
      });

      await user.click(screen.getByRole('button', { name: /save achievements/i }));
      await screen.findByText(/achievement photos and details saved/i);

      const renderedImg = await screen.findByRole('img', { name: 'National Hackathon Trophy' });
      expect(renderedImg).toHaveAttribute('src', expectedUploadedUrl);

      // Open lightbox modal and close it
      await user.click(screen.getByRole('button', { name: /view full photo for national hackathon trophy/i }));
      await screen.findByRole('dialog', { name: 'National Hackathon Trophy' });
      await user.click(screen.getByRole('button', { name: /close photo preview/i }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'National Hackathon Trophy' })).not.toBeInTheDocument();
      });
    } finally {
      HTMLCanvasElement.prototype.getContext = origGetContext;
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      globalThis.Image = OrigImage;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  }, 15000);

  it('orders Lead Solupers on /team in the exact 10-role sequence and shows Members tab', async () => {
    const unorderedLeads = [
      { ...SOLUPERS_DATA[2], id: 100, name: 'Active Community Member', role: 'Member', status: 'Active', roleGroup: 'Member' },
      { ...SOLUPERS_DATA[2], id: 101, name: 'Member Media', role: 'Media Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 102, name: 'Member Finance', role: 'Finance Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 103, name: 'Member Accountability', role: 'Accountability Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 104, name: 'Member Research', role: 'Research Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 105, name: 'Member Legal', role: 'Legal Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 106, name: 'Member Event', role: 'Event Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 107, name: 'Member Docs', role: 'Documentation Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 108, name: 'Member Command', role: 'Command Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 109, name: 'Member Tech', role: 'Technical Lead', status: 'Active', roleGroup: 'Lead' },
      { ...SOLUPERS_DATA[2], id: 110, name: 'Member President', role: 'President', status: 'Active', roleGroup: 'Lead' },
    ];

    const fetchMock = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
      'GET /api/team': () => jsonResponse(200, { profiles: unorderedLeads }),
    });

    renderAt('/team', fetchMock);
    await screen.findByText('Member President', {}, { timeout: 4000 });

    const expectedOrder = [
      'Member President',
      'Member Tech',
      'Member Command',
      'Member Docs',
      'Member Event',
      'Member Legal',
      'Member Research',
      'Member Accountability',
      'Member Finance',
      'Member Media',
    ];

    const headings = expectedOrder.map((name) => screen.getByText(name));
    for (let i = 0; i < headings.length - 1; i += 1) {
      expect(
        headings[i].compareDocumentPosition(headings[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /^members$/i }));
    await screen.findByText('Active Community Member');
  });

  it('shows club Events, Achievements, and Surveys image controls strictly to ADMIN/SUPERADMIN and hides them from MEMBER', async () => {
    const memberFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: {} }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
    });

    const { unmount: unmountMemberEvents } = renderAt('/events', memberFetch);
    await screen.findByText(/events protocol/i, {}, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /add event/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit event/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /change photo/i })).not.toBeInTheDocument();
    unmountMemberEvents();

    const { unmount: unmountMemberGallery } = renderAt('/gallery', memberFetch);
    await screen.findByText(/digital museum/i, {}, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /add club achievement photo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /change photo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit achievement/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /remove achievement/i })).not.toBeInTheDocument();
    const memberUserEvt = userEvent.setup();
    await memberUserEvt.click(screen.getByRole('button', { name: /^surveys$/i }));
    expect(screen.queryByRole('button', { name: /add survey/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit survey/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /remove survey/i })).not.toBeInTheDocument();
    unmountMemberGallery();

    let savedSections = {};
    const adminFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: savedSections }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
      'PUT /api/admin/site-content/clubSurveys': async (_url, init) => {
        const body = JSON.parse(init.body);
        savedSections = {
          ...savedSections,
          clubSurveys: {
            sectionKey: 'clubSurveys',
            title: 'Club Surveys',
            data: body.data,
          },
        };
        return jsonResponse(200, { section: savedSections.clubSurveys });
      },
    });

    const { unmount: unmountAdminEvents } = renderAt('/events', adminFetch);
    await screen.findByRole('button', { name: /^add event$/i }, { timeout: 4000 });
    expect(screen.getAllByRole('button', { name: /edit event/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /change photo/i }).length).toBeGreaterThan(0);
    unmountAdminEvents();

    const user = userEvent.setup();
    renderAt('/gallery', adminFetch);
    await screen.findByRole('button', { name: /add club achievement photo/i }, { timeout: 4000 });
    expect(screen.getAllByRole('button', { name: /change photo/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /edit achievement/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /remove achievement/i }).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /^surveys$/i }));
    await screen.findByRole('button', { name: /^add survey$/i });
    expect(screen.getAllByRole('button', { name: /change photo/i }).length).toBeGreaterThan(0);
    const editButtons = screen.getAllByRole('button', { name: /edit survey/i });
    expect(editButtons.length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /remove survey/i }).length).toBeGreaterThan(0);

    // Edit the first survey and verify it updates via PUT /api/admin/site-content/clubSurveys
    await user.click(editButtons[0]);
    const titleInput = await screen.findByLabelText(/survey title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Campus Survey');
    await user.click(screen.getByRole('button', { name: /update survey/i }));
    await screen.findByRole('heading', { name: 'Updated Campus Survey' });

    // Remove the updated survey and verify it disappears
    await user.click(screen.getByRole('button', { name: /remove survey updated campus survey/i }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Updated Campus Survey' })).not.toBeInTheDocument();
    });
  }, 30000);

  it('shows Add New Era on /legacy strictly to SUPERADMIN (hidden from MEMBER and ADMIN) and saves new era to top of Presidential Map', async () => {
    const memberFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: {} }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
    });

    const { unmount: unmountMember } = renderAt('/legacy', memberFetch);
    await screen.findByRole('heading', { name: /presidential map/i, level: 3 }, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /add new era/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit era/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add milestone/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit milestone/i })).not.toBeInTheDocument();
    unmountMember();

    const adminFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: {} }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
    });

    const { unmount: unmountAdmin } = renderAt('/legacy', adminFetch);
    await screen.findByRole('heading', { name: /presidential map/i, level: 3 }, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /add new era/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit era/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add milestone/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit milestone/i })).not.toBeInTheDocument();
    unmountAdmin();

    const superUser = {
      id: 'usr-super-1',
      username: 'super_admin',
      displayName: 'Super Admin',
      role: 'SUPERADMIN',
    };

    let savedSections = {};
    const superFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: superUser, redirectTo: '/superadmin' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: savedSections }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
      'PUT /api/admin/site-content/legacyEras': async (_url, init) => {
        const body = JSON.parse(init.body);
        savedSections = {
          ...savedSections,
          legacyEras: {
            sectionKey: 'legacyEras',
            title: 'Presidential Map Eras',
            data: body.data,
          },
        };
        return jsonResponse(200, { section: savedSections.legacyEras });
      },
      'PUT /api/admin/site-content/legacyJourney': async (_url, init) => {
        const body = JSON.parse(init.body);
        savedSections = {
          ...savedSections,
          legacyJourney: {
            sectionKey: 'legacyJourney',
            title: 'Journey Timeline',
            data: body.data,
          },
        };
        return jsonResponse(200, { section: savedSections.legacyJourney });
      },
    });

    const user = userEvent.setup();
    renderAt('/legacy', superFetch);
    const addBtn = await screen.findByRole('button', { name: /add new era/i }, { timeout: 4000 });
    await user.click(addBtn);

    await user.type(screen.getByLabelText(/era title & period/i), 'Era IV President (Jan 2027 - June 2027)');
    await user.type(screen.getByLabelText(/leader name/i), 'Aarav & Meera');
    await user.type(screen.getByLabelText(/description/i), 'Leading the next chapter of Solupers.');
    await user.click(screen.getByRole('button', { name: /save era/i }));

    await screen.findByText('Era IV President (Jan 2027 - June 2027)');
    await screen.findByText('Aarav & Meera');

    // Edit the newly added era via Edit button
    await user.click(screen.getByRole('button', { name: /edit era era iv president/i }));
    const leaderInput = await screen.findByLabelText(/leader name/i);
    await user.clear(leaderInput);
    await user.type(leaderInput, 'Aarav Kulkarni & Meera Joshi');
    await user.click(screen.getByRole('button', { name: /update era/i }));

    await screen.findByText('Aarav Kulkarni & Meera Joshi');

    // Add and edit a Journey Timeline milestone
    await user.click(screen.getByRole('button', { name: /add milestone/i }));
    await user.type(screen.getByLabelText(/^date$/i), 'September 2026');
    await user.type(screen.getByLabelText(/^tag$/i), 'Summit');
    await user.type(screen.getByLabelText(/milestone title/i), 'Annual Tech Summit');
    await user.type(screen.getByLabelText(/^description$/i), 'First annual summit.');
    await user.click(screen.getByRole('button', { name: /save milestone/i }));

    await screen.findByRole('heading', { name: 'Annual Tech Summit' });

    await user.click(screen.getByRole('button', { name: /edit milestone annual tech summit/i }));
    const milestoneTitle = await screen.findByLabelText(/milestone title/i);
    await user.clear(milestoneTitle);
    await user.type(milestoneTitle, 'Solupers Tech Summit 2026');
    await user.click(screen.getByRole('button', { name: /update milestone/i }));

    await screen.findByRole('heading', { name: 'Solupers Tech Summit 2026' });
  });

  it('shows Add/Edit/Remove Project controls on /projects strictly to SUPERADMIN', async () => {
    const memberFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: {} }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
    });

    const { unmount: unmountMember } = renderAt('/projects', memberFetch);
    await screen.findByText(/the arsenal/i, {}, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /add project/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit project/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /remove project/i })).not.toBeInTheDocument();
    unmountMember();

    const adminFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: {} }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
    });

    const { unmount: unmountAdmin } = renderAt('/projects', adminFetch);
    await screen.findByText(/the arsenal/i, {}, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /add project/i })).not.toBeInTheDocument();
    unmountAdmin();

    const superUser = {
      id: 'usr-super-1',
      username: 'super_admin',
      displayName: 'Super Admin',
      role: 'SUPERADMIN',
    };

    let savedSections = {};
    const superFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: superUser, redirectTo: '/superadmin' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: savedSections }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
      'PUT /api/admin/site-content/projects': async (_url, init) => {
        const body = JSON.parse(init.body);
        savedSections = {
          projects: {
            sectionKey: 'projects',
            title: 'Projects Arsenal',
            data: body.data,
          },
        };
        return jsonResponse(200, { section: savedSections.projects });
      },
    });

    const user = userEvent.setup();
    renderAt('/projects', superFetch);
    await user.click(await screen.findByRole('button', { name: /add project/i }, { timeout: 4000 }));
    await user.type(screen.getByLabelText(/project title/i), 'Solupers Hub');
    await user.type(screen.getByLabelText(/^description$/i), 'Internal club management platform.');
    await user.type(screen.getByLabelText(/tags/i), 'React, Node.js');
    await user.click(screen.getByRole('button', { name: /save project/i }));

    await screen.findByRole('heading', { name: 'Solupers Hub' });

    await user.click(screen.getByRole('button', { name: /edit project solupers hub/i }));
    const titleInput = await screen.findByLabelText(/project title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Solupers Hub v2');
    await user.click(screen.getByRole('button', { name: /update project/i }));

    await screen.findByRole('heading', { name: 'Solupers Hub v2' });

    await user.click(screen.getByRole('button', { name: /remove project solupers hub v2/i }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Solupers Hub v2' })).not.toBeInTheDocument();
    });
  }, 30000);

  it('shows Add/Edit/Remove Collab controls on /collabs strictly to SUPERADMIN', async () => {
    const memberFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: {} }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
    });

    const { unmount: unmountMember } = renderAt('/collabs', memberFetch);
    await screen.findByText(/our collaborations & community network/i, {}, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /add new collab/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit collab/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /remove collab/i })).not.toBeInTheDocument();
    unmountMember();

    const adminFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: {} }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
    });

    const { unmount: unmountAdmin } = renderAt('/collabs', adminFetch);
    await screen.findByText(/our collaborations & community network/i, {}, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /add new collab/i })).not.toBeInTheDocument();
    unmountAdmin();

    const superUser = {
      id: 'usr-super-1',
      username: 'super_admin',
      displayName: 'Super Admin',
      role: 'SUPERADMIN',
    };

    let savedSections = {};
    const superFetch = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: superUser, redirectTo: '/superadmin' }),
      'GET /api/site/content': () => jsonResponse(200, { sections: savedSections }),
      'GET /api/posts': () => jsonResponse(200, { posts: [] }),
      'PUT /api/admin/site-content/collaborations': async (_url, init) => {
        const body = JSON.parse(init.body);
        savedSections = {
          collaborations: {
            sectionKey: 'collaborations',
            title: 'Collaborations & Community Network',
            data: body.data,
          },
        };
        return jsonResponse(200, { section: savedSections.collaborations });
      },
    });

    const user = userEvent.setup();
    renderAt('/collabs', superFetch);
    await user.click(await screen.findByRole('button', { name: /add new collab/i }, { timeout: 4000 }));
    await user.type(screen.getByLabelText(/community \/ partner name/i), 'GDG Pune');
    await user.type(screen.getByLabelText(/^description$/i), 'Local Google Developer Group.');
    await user.type(screen.getByLabelText(/logo image/i), 'https://example.com/gdg.png');
    await user.click(screen.getByRole('button', { name: /save collab/i }));

    await screen.findByRole('heading', { name: 'GDG Pune' });

    await user.click(screen.getByRole('button', { name: /edit collab gdg pune/i }));
    const nameInput = await screen.findByLabelText(/community \/ partner name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'GDG Cloud Pune');
    await user.click(screen.getByRole('button', { name: /update collab/i }));

    await screen.findByRole('heading', { name: 'GDG Cloud Pune' });

    await user.click(screen.getByRole('button', { name: /remove collab gdg cloud pune/i }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'GDG Cloud Pune' })).not.toBeInTheDocument();
    });
  }, 30000);

  it('renders Blogs tab in member profile (/team/9) and lets linked owner upload and publish blogs to main site', async () => {
    const user = userEvent.setup();
    const storedProfile = {
      ...SOLUPERS_DATA.find((p) => p.id === 9),
      blogs: [
        {
          id: 'pub-profile-1',
          title: 'Existing Profile Dispatch',
          slug: 'existing-profile-dispatch',
          targetSection: 'blogs',
          summary: 'Previously published article from Hariom.',
          content: 'Full existing profile article content.',
          coverImageUrl: null,
          sourceName: 'Solupers Archive',
          sourceUrl: 'https://houseofsolupers.com/archive',
          tags: ['Community'],
          publishedAt: '2027-01-01T08:00:00.000Z',
          author: { id: memberUser.id, username: memberUser.username, displayName: memberUser.displayName, role: 'MEMBER' },
        },
      ],
    };

    const myPosts = [...storedProfile.blogs];
    const fetchMock = createProfileFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/member/profile': () => jsonResponse(200, { profile: storedProfile }),
      'GET /api/team/9': () => jsonResponse(200, { profile: storedProfile }),
      'GET /api/posts': () => jsonResponse(200, { posts: storedProfile.blogs }),
      'GET /api/site/content': () => jsonResponse(200, { sections: {} }),
      'GET /api/member/posts': () => jsonResponse(200, { posts: [...myPosts] }),
      'POST /api/member/posts': (_url, init) => {
        const body = JSON.parse(init.body);
        const created = {
          id: 'pub-profile-2',
          slug: 'new-member-profile-blog',
          ...body,
          publishedAt: '2027-01-01T12:00:00.000Z',
          author: { id: memberUser.id, username: memberUser.username, displayName: memberUser.displayName, role: 'MEMBER' },
        };
        myPosts.unshift(created);
        storedProfile.blogs = [created, ...storedProfile.blogs];
        return jsonResponse(201, { post: created });
      },
    });

    renderAt('/team/9', fetchMock);
    await screen.findByText('Hariom Sandve', {}, { timeout: 4000 });

    await user.click(screen.getByRole('button', { name: /blogs/i }));
    expect(await screen.findByText('Existing Profile Dispatch')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /solupers archive/i })).toHaveAttribute(
      'href',
      'https://houseofsolupers.com/archive',
    );

    await user.click(screen.getByRole('button', { name: /add \/ manage blog/i }));
    await user.type(screen.getByLabelText(/blog post title/i), 'New Member Profile Blog');
    await user.type(
      screen.getByLabelText(/blog post summary/i),
      'Summary written from member profile.',
    );
    await user.type(screen.getByLabelText(/blog source name/i), 'Medium Engineering');
    await user.type(screen.getByLabelText(/blog source url/i), 'https://medium.com/solupers');
    await user.type(screen.getByLabelText(/blog tags/i), 'React, UI');
    await user.type(
      screen.getByLabelText(/blog post content/i),
      'Complete walkthrough authored inside profile.',
    );
    await user.click(screen.getByRole('button', { name: /publish to main site/i }));

    expect(await screen.findByText(/Published directly to the main site/i)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'New Member Profile Blog' })).toBeInTheDocument();
  }, 15000);
});
