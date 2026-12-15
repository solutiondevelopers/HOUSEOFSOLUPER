async function parseErrorPayload(response, fallback) {
  try {
    const data = await response.json();
    if (data && typeof data.error === 'string' && data.error.trim()) {
      return {
        message: data.error,
        code: typeof data.code === 'string' ? data.code : null,
      };
    }
  } catch {
    // Ignore non-JSON error bodies
  }
  return { message: fallback, code: null };
}

async function requestJson(url, options = {}, fallbackError = 'Request failed.') {
  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const { message, code } = await parseErrorPayload(response, fallbackError);
    const error = new Error(message);
    error.status = response.status;
    if (code) error.code = code;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function fetchSessionState() {
  const response = await fetch('/api/auth/me', {
    method: 'GET',
    credentials: 'include',
  });

  if (response.status === 401) {
    const { message, code } = await parseErrorPayload(response, '');
    return {
      user: null,
      idleTimeoutMs: null,
      expiredNotice: code === 'ADMIN_IDLE_TIMEOUT' ? message : '',
    };
  }

  if (!response.ok) {
    const { message, code } = await parseErrorPayload(response, 'Failed to verify session.');
    const error = new Error(message);
    error.status = response.status;
    if (code) error.code = code;
    throw error;
  }

  const data = await response.json();
  return {
    user: data.user ?? null,
    idleTimeoutMs:
      typeof data.idleTimeoutMs === 'number' && data.idleTimeoutMs > 0
        ? data.idleTimeoutMs
        : null,
    expiredNotice: '',
  };
}

export async function fetchCurrentUser() {
  const { user } = await fetchSessionState();
  return user;
}

export async function loginWithCredentials({ username, password }) {
  return requestJson(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    },
    'Authentication failed.',
  );
}

export async function logoutSession() {
  await requestJson(
    '/api/auth/logout',
    { method: 'POST' },
    'Failed to sign out.',
  );
}

export async function fetchMemberDashboard() {
  return requestJson('/api/member/dashboard', { method: 'GET' }, 'Failed to load member dashboard.');
}

export async function fetchAdminDashboard() {
  return requestJson('/api/admin/dashboard', { method: 'GET' }, 'Failed to load admin dashboard.');
}

export async function fetchAdminUsers() {
  return requestJson('/api/admin/users', { method: 'GET' }, 'Failed to load users.');
}

export async function createAdminUser(payload) {
  return requestJson(
    '/api/admin/users',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    'Failed to create user.',
  );
}

export async function updateAdminUser(userId, payload) {
  return requestJson(
    `/api/admin/users/${encodeURIComponent(userId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    'Failed to update user.',
  );
}

export async function fetchAdminEscalations() {
  return requestJson(
    '/api/admin/escalations',
    { method: 'GET' },
    'Failed to load escalation tickets.',
  );
}

export async function updateAdminEscalation(ticketId, payload) {
  return requestJson(
    `/api/admin/escalations/${encodeURIComponent(ticketId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    'Failed to update escalation ticket.',
  );
}
