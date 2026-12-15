async function parseErrorMessage(response, fallback) {
  try {
    const data = await response.json();
    if (data && typeof data.error === 'string' && data.error.trim()) {
      return data.error;
    }
  } catch {
    // Ignore non-JSON error bodies
  }
  return fallback;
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
    const error = new Error(await parseErrorMessage(response, fallbackError));
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function fetchCurrentUser() {
  const response = await fetch('/api/auth/me', {
    method: 'GET',
    credentials: 'include',
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    const error = new Error(await parseErrorMessage(response, 'Failed to verify session.'));
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return data.user ?? null;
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
