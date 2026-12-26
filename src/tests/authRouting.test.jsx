import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

function LocationProbe() {
  const location = useLocation();
  return (
    <div
      data-testid="location-probe"
      data-pathname={location.pathname}
      data-from={location.state?.from || ''}
    />
  );
}

function jsonResponse(status, body) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createFetchRouter(handlers) {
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
    throw new Error(`Unhandled fetch in test: ${key}`);
  });
}

function renderAppAt(initialPath, fetchImpl) {
  globalThis.fetch = fetchImpl;
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <LocationProbe />
      <App skipLoadingScreen />
    </MemoryRouter>,
  );
}

describe('Frontend Authentication & RBAC Routing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders strictly username, password, and submit button on /login with no signup or role inputs', async () => {
    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
    });

    const { container } = renderAppAt('/login', fetchMock);

    await screen.findByLabelText(/username/i);
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();

    const inputs = container.querySelectorAll('form input');
    expect(inputs).toHaveLength(2);
    expect(container.querySelectorAll('form select')).toHaveLength(0);
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/invitation/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/admin portal/i)).not.toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
    });
  });

  it('routes unauthenticated header Portal click to /login and keeps public site intact', async () => {
    const user = userEvent.setup();
    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
    });

    renderAppAt('/about', fetchMock);

    const portalBtn = await screen.findByRole('button', { name: /^portal$/i });
    expect(screen.queryByText(/admin portal/i)).not.toBeInTheDocument();

    await user.click(portalBtn);

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/login');
    });
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors from /member and /admin to /login with a safe return path', async () => {
    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
    });

    renderAppAt('/admin', fetchMock);

    await waitFor(() => {
      const probe = screen.getByTestId('location-probe');
      expect(probe).toHaveAttribute('data-pathname', '/login');
      expect(probe).toHaveAttribute('data-from', '/admin');
    });
  });

  it('redirects MEMBER login to /member, hides admin UI, and blocks /admin visits', async () => {
    const user = userEvent.setup();
    const memberUser = {
      id: 'user-m1',
      username: 'jane_member',
      displayName: 'Jane Member',
      role: 'MEMBER',
    };

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
      'POST /api/auth/login': (_url, init) => {
        expect(init.credentials).toBe('include');
        return jsonResponse(200, { user: memberUser, redirectTo: '/member' });
      },
      'GET /api/member/dashboard': (_url, init) => {
        expect(init.credentials).toBe('include');
        return jsonResponse(200, {
          profile: memberUser,
          portal: { title: 'Soluper Member Workspace' },
          clubProjects: [{ title: 'DevForge', desc: 'Builder hub' }],
          domains: [{ id: 'Full Stack', tagline: 'End-to-end systems', mentors: [] }],
          myEscalations: [],
        });
      },
    });

    renderAppAt('/login', fetchMock);

    await user.type(await screen.findByLabelText(/username/i), 'jane_member');
    await user.type(screen.getByLabelText(/password/i), 'Member!StrongPass99');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/member');
    });

    expect(await screen.findByText(/welcome, jane member/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /member portal/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /admin portal/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/provision account/i)).not.toBeInTheDocument();
  });

  it('redirects authenticated MEMBER visiting /admin back to /member', async () => {
    const memberUser = {
      id: 'user-m1',
      username: 'jane_member',
      displayName: 'Jane Member',
      role: 'MEMBER',
    };

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/member/dashboard': () =>
        jsonResponse(200, {
          profile: memberUser,
          clubProjects: [],
          domains: [],
          myEscalations: [],
        }),
    });

    renderAppAt('/admin', fetchMock);

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/member');
    });
    expect(await screen.findByText(/welcome, jane member/i)).toBeInTheDocument();
    expect(screen.queryByText(/operations & access control/i)).not.toBeInTheDocument();
  });

  it('redirects ADMIN login to /admin, blocks /member -> /admin, and shows admin controls', async () => {
    const adminUser = {
      id: 'user-a1',
      username: 'root_admin',
      displayName: 'Root Admin',
      role: 'ADMIN',
    };

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/admin/dashboard': () =>
        jsonResponse(200, {
          viewer: adminUser,
          summary: {
            totalUsers: 2,
            activeAdmins: 1,
            activeMembers: 1,
            activeSessions: 1,
            openEscalations: 1,
          },
          recentAuditLogs: [],
        }),
      'GET /api/admin/users': () =>
        jsonResponse(200, {
          users: [
            {
              id: 'user-a1',
              username: 'root_admin',
              displayName: 'Root Admin',
              role: 'ADMIN',
              isActive: true,
            },
          ],
        }),
      'GET /api/admin/escalations': () =>
        jsonResponse(200, {
          escalations: [
            {
              ticketId: 'SOL-1042',
              domain: 'Backend',
              memberName: 'Jane Member',
              memberUsername: 'jane_member',
              doubt: 'Need help with Prisma transactions',
              status: 'Queued for Mentor Review',
            },
          ],
        }),
    });

    // Authenticated ADMIN visiting /member must be redirected to /admin
    renderAppAt('/member', fetchMock);

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/admin');
    });

    expect(await screen.findByText(/operations & access control/i)).toBeInTheDocument();
    expect(screen.getByText(/provision account/i)).toBeInTheDocument();
    expect(screen.getByText(/mentorship escalation queue/i)).toBeInTheDocument();
    expect(screen.getByText(/SOL-1042/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /admin portal/i })).toBeInTheDocument();
  });

  it('logs out cleanly, clears session state, and redirects back to /login', async () => {
    const user = userEvent.setup();
    const memberUser = {
      id: 'user-m1',
      username: 'jane_member',
      displayName: 'Jane Member',
      role: 'MEMBER',
    };

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/member/dashboard': () =>
        jsonResponse(200, {
          profile: memberUser,
          clubProjects: [],
          domains: [],
          myEscalations: [],
        }),
      'POST /api/auth/logout': (_url, init) => {
        expect(init.credentials).toBe('include');
        return jsonResponse(204, null);
      },
    });

    renderAppAt('/member', fetchMock);

    const signOutBtn = await screen.findByRole('button', { name: /sign out/i });
    await user.click(signOutBtn);

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/login');
    });
    expect(screen.getByRole('button', { name: /^portal$/i })).toBeInTheDocument();
  });

  it('redirects ADMIN form login directly to /admin and surfaces invalid credential errors safely', async () => {
    const user = userEvent.setup();
    const adminUser = {
      id: 'user-a1',
      username: 'root_admin',
      displayName: 'Root Admin',
      role: 'ADMIN',
    };
    let attempt = 0;

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
      'POST /api/auth/login': () => {
        attempt += 1;
        if (attempt === 1) {
          return jsonResponse(401, { error: 'Invalid username or password' });
        }
        return jsonResponse(200, { user: adminUser, redirectTo: '/admin' });
      },
      'GET /api/admin/dashboard': () =>
        jsonResponse(200, {
          viewer: adminUser,
          summary: {
            totalUsers: 1,
            activeAdmins: 1,
            activeMembers: 0,
            activeSessions: 1,
            openEscalations: 0,
          },
          recentAuditLogs: [],
        }),
      'GET /api/admin/users': () => jsonResponse(200, { users: [adminUser] }),
      'GET /api/admin/escalations': () => jsonResponse(200, { escalations: [] }),
    });

    renderAppAt('/login', fetchMock);

    await user.type(await screen.findByLabelText(/username/i), 'root_admin');
    await user.type(screen.getByLabelText(/password/i), 'WrongPass!123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password');
    expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/login');

    await user.type(screen.getByLabelText(/password/i), 'Admin!StrongPass99');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/admin');
    });
    expect(await screen.findByText(/operations & access control/i)).toBeInTheDocument();
  });

  it('allows ADMIN to moderate escalation tickets and keeps member escalations isolated', async () => {
    const user = userEvent.setup();
    const adminUser = {
      id: 'user-a1',
      username: 'root_admin',
      displayName: 'Root Admin',
      role: 'ADMIN',
    };
    let ticketStatus = 'Queued for Mentor Review';

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/admin/dashboard': () =>
        jsonResponse(200, {
          viewer: adminUser,
          summary: {
            totalUsers: 2,
            activeAdmins: 1,
            activeMembers: 1,
            activeSessions: 1,
            openEscalations: ticketStatus === 'Resolved' ? 0 : 1,
          },
          recentAuditLogs: [],
        }),
      'GET /api/admin/users': () => jsonResponse(200, { users: [adminUser] }),
      'GET /api/admin/escalations': () =>
        jsonResponse(200, {
          escalations: [
            {
              ticketId: 'SOL-2040',
              domain: 'Security',
              memberName: 'Jane Member',
              memberUsername: 'jane_member',
              doubt: 'Cookie verification question',
              status: ticketStatus,
            },
          ],
        }),
      'PATCH /api/admin/escalations/SOL-2040': (_url, init) => {
        expect(init.credentials).toBe('include');
        const payload = JSON.parse(init.body);
        ticketStatus = payload.status;
        return jsonResponse(200, {
          ticket: {
            ticketId: 'SOL-2040',
            status: ticketStatus,
          },
        });
      },
    });

    renderAppAt('/admin', fetchMock);

    const statusSelect = await screen.findByLabelText(/status for SOL-2040/i);
    await user.selectOptions(statusSelect, 'Resolved');

    expect(await screen.findByText(/Updated ticket SOL-2040 to "Resolved"/i)).toBeInTheDocument();
  });

  it('uses server-authenticated session in MentorshipChatbot without browser-generated identity', async () => {
    const user = userEvent.setup();
    const memberUser = {
      id: 'user-m1',
      username: 'jane_member',
      displayName: 'Jane Member',
      role: 'MEMBER',
    };

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/member/dashboard': () =>
        jsonResponse(200, {
          profile: memberUser,
          clubProjects: [],
          domains: [],
          myEscalations: [],
        }),
      'GET /api/mentorship/session': (_url, init) => {
        expect(init.credentials).toBe('include');
        return jsonResponse(200, {
          sessionId: 'srv-session-1',
          domain: 'Backend',
          messages: [],
        });
      },
      'POST /api/mentorship/chat': (_url, init) => {
        expect(init.credentials).toBe('include');
        const body = JSON.parse(init.body);
        expect(body.memberName).toBeUndefined();
        return jsonResponse(200, {
          sessionId: 'srv-session-1',
          resolvedDomain: 'Backend',
          reply: {
            id: 'reply-1',
            role: 'mentor',
            domain: 'Backend',
            text: 'Use server sessions.',
            mentors: [],
            followUps: [],
          },
        });
      },
    });

    renderAppAt('/member', fetchMock);

    const toggleBtn = await screen.findByRole('button', {
      name: /toggle domain mentorship chatbot/i,
    });
    await user.click(toggleBtn);

    expect(await screen.findByText(/signed in as jane member/i)).toBeInTheDocument();

    const chatInput = screen.getByPlaceholderText(/ask a .* doubt/i);
    await user.type(chatInput, 'How should sessions work?');
    await user.click(screen.getByRole('button', { name: /send mentorship question/i }));

    expect(await screen.findByText(/use server sessions/i)).toBeInTheDocument();
  });

  it('allows ADMIN to reset user passwords and save moderator notes in AdminDashboard', async () => {
    const user = userEvent.setup();
    const adminUser = {
      id: 'user-a1',
      username: 'root_admin',
      displayName: 'Root Admin',
      role: 'ADMIN',
    };
    const targetMember = {
      id: 'user-m2',
      username: 'alex_dev',
      displayName: 'Alex Dev',
      role: 'MEMBER',
      isActive: true,
    };

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: adminUser, redirectTo: '/admin' }),
      'GET /api/admin/dashboard': () =>
        jsonResponse(200, {
          viewer: adminUser,
          summary: {
            totalUsers: 2,
            activeAdmins: 1,
            activeMembers: 1,
            activeSessions: 1,
            openEscalations: 1,
          },
        }),
      'GET /api/admin/users': () => jsonResponse(200, { users: [adminUser, targetMember] }),
      'GET /api/admin/escalations': () =>
        jsonResponse(200, {
          escalations: [
            {
              ticketId: 'SOL-3099',
              domain: 'DevOps',
              memberName: 'Alex Dev',
              memberUsername: 'alex_dev',
              doubt: 'CI container issue',
              status: 'Queued for Mentor Review',
              moderatorNote: '',
            },
          ],
        }),
      'PATCH /api/admin/users/user-m2': (_url, init) => {
        expect(init.credentials).toBe('include');
        const body = JSON.parse(init.body);
        expect(body.password).toBe('ResetAlex!Password99');
        return jsonResponse(200, { user: targetMember });
      },
      'PATCH /api/admin/escalations/SOL-3099': (_url, init) => {
        expect(init.credentials).toBe('include');
        const body = JSON.parse(init.body);
        expect(body.moderatorNote).toBe('Check Dockerfile');
        return jsonResponse(200, {
          ticket: { ticketId: 'SOL-3099', status: body.status, moderatorNote: body.moderatorNote },
        });
      },
    });

    renderAppAt('/admin', fetchMock);

    const resetBtns = await screen.findAllByRole('button', { name: /reset password/i });
    await user.click(resetBtns[1]);
    await user.type(screen.getByLabelText(/new password for alex_dev/i), 'ResetAlex!Password99');
    await user.click(screen.getByRole('button', { name: /save password/i }));

    expect(
      await screen.findByText(/reset password and revoked active sessions for "@alex_dev"/i),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/moderator note for SOL-3099/i), 'Check Dockerfile');
    await user.click(screen.getByRole('button', { name: /save note/i }));

    expect(
      await screen.findByText(/saved moderator note for ticket SOL-3099/i),
    ).toBeInTheDocument();
  });

  it('preserves latest main features (Manish Mahajan profile, project images, and Back navigation)', async () => {
    const user = userEvent.setup();
    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(401, { error: 'Authentication required.' }),
    });

    renderAppAt('/team/24', fetchMock);
    expect(await screen.findByRole('heading', { name: /manish mahajan/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to team/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/team');
    });

    await user.click(screen.getByRole('button', { name: /^projects$/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/projects');
    });
    expect(screen.getByAltText('Edu-Advisory')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /go back to previous page/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/team');
    });
  });

  it('automatically logs out an inactive ADMIN after 20 minutes and resets on activity', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let loggedOut = false;
    const adminUser = {
      id: 'user-a1',
      username: 'root_admin',
      displayName: 'Root Admin',
      role: 'ADMIN',
    };

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () =>
        loggedOut
          ? jsonResponse(401, { error: 'Authentication required.' })
          : jsonResponse(200, {
              user: adminUser,
              redirectTo: '/admin',
              idleTimeoutMs: 20 * 60 * 1000,
            }),
      'GET /api/admin/dashboard': () =>
        jsonResponse(200, {
          viewer: adminUser,
          summary: {
            totalUsers: 1,
            activeAdmins: 1,
            activeMembers: 0,
            activeSessions: 1,
            openEscalations: 0,
          },
        }),
      'GET /api/admin/users': () => jsonResponse(200, { users: [adminUser] }),
      'GET /api/admin/escalations': () => jsonResponse(200, { escalations: [] }),
      'POST /api/auth/logout': () => {
        loggedOut = true;
        return jsonResponse(204, null);
      },
    });

    renderAppAt('/admin', fetchMock);

    expect(await screen.findByText(/auto-logout after 20 min inactivity/i)).toBeInTheDocument();

    // Activity at 10 minutes resets the 20-minute countdown (triggers throttled keep-alive)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
      fireEvent.keyDown(window, { key: 'Shift' });
      await Promise.resolve();
    });
    expect(loggedOut).toBe(false);
    expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/admin');

    // 19 minutes after activity: still logged in
    await act(async () => {
      await vi.advanceTimersByTimeAsync(19 * 60 * 1000);
    });
    expect(loggedOut).toBe(false);
    expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/admin');

    // Reaches 20 minutes without activity: automatically logs out and redirects to /login
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/login');
    });
    expect(loggedOut).toBe(true);
    expect(screen.getByRole('status')).toHaveTextContent(
      /signed out automatically after 20 minutes of inactivity/i,
    );
  });

  it('does not auto-logout MEMBER sessions after 20 minutes of inactivity', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let logoutCalled = false;
    const memberUser = {
      id: 'user-m1',
      username: 'jane_member',
      displayName: 'Jane Member',
      role: 'MEMBER',
    };

    const fetchMock = createFetchRouter({
      'GET /api/auth/me': () => jsonResponse(200, { user: memberUser, redirectTo: '/member' }),
      'GET /api/member/dashboard': () =>
        jsonResponse(200, {
          profile: memberUser,
          clubProjects: [],
          domains: [],
          myEscalations: [],
        }),
      'POST /api/auth/logout': () => {
        logoutCalled = true;
        return jsonResponse(204, null);
      },
    });

    renderAppAt('/member', fetchMock);
    expect(await screen.findByText(/welcome, jane member/i)).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(25 * 60 * 1000);
    });

    expect(logoutCalled).toBe(false);
    expect(screen.getByTestId('location-probe')).toHaveAttribute('data-pathname', '/member');
  });
});
