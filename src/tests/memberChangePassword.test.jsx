import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/authState';
import { TeamProvider } from '../context/TeamContext';
import MemberDashboard from '../features/auth/MemberDashboard';

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const MEMBER_USER = {
  id: 'member-1',
  username: 'alex_member',
  displayName: 'Alex Member',
  role: 'MEMBER',
};

function renderMemberDashboard({ theme = 'dark', refreshSession = vi.fn(), handlers = {} } = {}) {
  globalThis.fetch = vi.fn(async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || 'GET').toUpperCase();
    const key = `${method} ${url}`;

    if (handlers[key]) {
      return handlers[key](url, init);
    }
    if (key === 'GET /api/member/dashboard') {
      return jsonResponse(200, {
        profile: MEMBER_USER,
        clubProjects: [],
        domains: [],
        myEscalations: [],
      });
    }
    if (key === 'GET /api/member/profile') {
      return jsonResponse(200, { profile: null });
    }
    if (key === 'GET /api/member/posts') {
      return jsonResponse(200, { posts: [] });
    }
    if (key === 'GET /api/team') {
      return jsonResponse(200, { profiles: [] });
    }
    throw new Error(`Unhandled fetch in test: ${key}`);
  });

  const authValue = {
    user: MEMBER_USER,
    loading: false,
    error: '',
    sessionNotice: '',
    clearSessionNotice: vi.fn(),
    adminIdleTimeoutMs: 20 * 60 * 1000,
    refreshSession,
    login: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <MemoryRouter initialEntries={['/member']}>
      <AuthContext.Provider value={authValue}>
        <TeamProvider>
          <MemberDashboard theme={theme} />
        </TeamProvider>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe('MemberDashboard Account Security (Self-Service Change Password)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Account Security at the very bottom after My Escalated Doubts', async () => {
    renderMemberDashboard();

    const securityHeading = await screen.findByRole('heading', { name: /account security/i });
    const escalatedHeading = screen.getByRole('heading', { name: /my escalated doubts/i });

    const position = escalatedHeading.compareDocumentPosition(securityHeading);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(screen.getByLabelText(/^current password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^new password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^confirm new password$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /update password/i })).toBeInTheDocument();
  });

  it('toggles Show/Hide visibility independently for all three password fields', async () => {
    const user = userEvent.setup();
    renderMemberDashboard();

    const currentInput = await screen.findByLabelText(/^current password$/i);
    const newInput = screen.getByLabelText(/^new password$/i);
    const confirmInput = screen.getByLabelText(/^confirm new password$/i);

    expect(currentInput).toHaveAttribute('type', 'password');
    expect(newInput).toHaveAttribute('type', 'password');
    expect(confirmInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show current password/i }));
    expect(currentInput).toHaveAttribute('type', 'text');
    expect(newInput).toHaveAttribute('type', 'password');
    expect(confirmInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show new password/i }));
    expect(newInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /show confirm new password/i }));
    expect(confirmInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /hide current password/i }));
    expect(currentInput).toHaveAttribute('type', 'password');
  });

  it('validates mismatch and weak password client-side before calling the API', async () => {
    const user = userEvent.setup();
    const passwordHandler = vi.fn();
    renderMemberDashboard({
      handlers: {
        'POST /api/member/password': passwordHandler,
      },
    });

    const currentInput = await screen.findByLabelText(/^current password$/i);
    const newInput = screen.getByLabelText(/^new password$/i);
    const confirmInput = screen.getByLabelText(/^confirm new password$/i);
    const submitBtn = screen.getByRole('button', { name: /update password/i });

    await user.type(currentInput, 'OldPassword!2026');
    await user.type(newInput, 'NewPassword!2027');
    await user.type(confirmInput, 'MismatchPass!2027');
    await user.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent(/do not match/i);
    expect(passwordHandler).not.toHaveBeenCalled();

    await user.clear(newInput);
    await user.clear(confirmInput);
    await user.type(newInput, 'weakpass');
    await user.type(confirmInput, 'weakpass');
    await user.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent(/between 12 and 128 characters/i);
    expect(passwordHandler).not.toHaveBeenCalled();

    await user.clear(newInput);
    await user.clear(confirmInput);
    await user.type(newInput, 'alex_member!2027');
    await user.type(confirmInput, 'alex_member!2027');
    await user.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent(/must not contain the username/i);
    expect(passwordHandler).not.toHaveBeenCalled();
  });

  it('shows incorrect current password error (400) without triggering session expiration', async () => {
    const user = userEvent.setup();
    const refreshSession = vi.fn();
    renderMemberDashboard({
      refreshSession,
      handlers: {
        'POST /api/member/password': () =>
          jsonResponse(400, {
            error: 'Current password is incorrect.',
            code: 'INVALID_CURRENT_PASSWORD',
          }),
      },
    });

    await user.type(await screen.findByLabelText(/^current password$/i), 'WrongPassword!1');
    await user.type(screen.getByLabelText(/^new password$/i), 'NewStrongPass!2027');
    await user.type(screen.getByLabelText(/^confirm new password$/i), 'NewStrongPass!2027');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/current password is incorrect/i);
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it('submits valid password update, shows success message, clears inputs, and resets toggles', async () => {
    const user = userEvent.setup();
    const passwordHandler = vi.fn((_url, init) => {
      expect(init.credentials).toBe('include');
      expect(JSON.parse(init.body)).toEqual({
        currentPassword: 'OldPassword!2026',
        newPassword: 'NewStrongPass!2027',
        confirmPassword: 'NewStrongPass!2027',
      });
      return jsonResponse(200, {
        message: 'Password updated successfully. All other active sessions have been signed out.',
      });
    });

    renderMemberDashboard({
      handlers: {
        'POST /api/member/password': passwordHandler,
      },
    });

    const currentInput = await screen.findByLabelText(/^current password$/i);
    const newInput = screen.getByLabelText(/^new password$/i);
    const confirmInput = screen.getByLabelText(/^confirm new password$/i);

    await user.type(currentInput, 'OldPassword!2026');
    await user.type(newInput, 'NewStrongPass!2027');
    await user.type(confirmInput, 'NewStrongPass!2027');
    await user.click(screen.getByRole('button', { name: /show new password/i }));
    expect(newInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/password updated successfully/i);
    });
    expect(passwordHandler).toHaveBeenCalledTimes(1);
    expect(currentInput).toHaveValue('');
    expect(newInput).toHaveValue('');
    expect(confirmInput).toHaveValue('');
    expect(newInput).toHaveAttribute('type', 'password');
  });

  it.each(['dark', 'light', 'bot'])('renders Account Security cleanly in %s theme', async (theme) => {
    renderMemberDashboard({ theme });
    const heading = await screen.findByRole('heading', { name: /account security/i });
    const card = heading.closest('section');
    expect(card).toBeInTheDocument();
    if (theme === 'bot') {
      expect(card.className).toContain('font-mono');
      expect(card.className).toContain('rounded-none');
    } else if (theme === 'light') {
      expect(card.className).toContain('bg-white/95');
    } else {
      expect(card.className).toContain('bg-slate-900/90');
    }
  });
});
