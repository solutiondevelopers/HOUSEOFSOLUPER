import { parseErrorPayload, requestJson } from './client';

export async function fetchPublicSiteContent() {
  return requestJson('/api/site/content', { method: 'GET' }, 'Failed to load site content.');
}

export async function fetchPublicPosts(section) {
  const qs = section ? `?section=${encodeURIComponent(section)}` : '';
  return requestJson(`/api/posts${qs}`, { method: 'GET' }, 'Failed to load published posts.');
}

export async function fetchPublicPostBySlug(slug) {
  return requestJson(
    `/api/posts/${encodeURIComponent(slug)}`,
    { method: 'GET' },
    'Failed to load blog post.',
  );
}

export async function uploadSiteMedia(file) {
  const response = await fetch('/api/site/media', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name || 'upload.png'),
    },
    body: file,
  });

  if (!response.ok) {
    const { message, code } = await parseErrorPayload(response, 'Failed to upload image.');
    const error = new Error(message);
    error.status = response.status;
    if (code) error.code = code;
    throw error;
  }

  return response.json();
}

export async function fetchMyPosts() {
  return requestJson('/api/member/posts', { method: 'GET' }, 'Failed to load your posts.');
}

export async function createMemberPost(payload) {
  return requestJson(
    '/api/member/posts',
    { method: 'POST', body: JSON.stringify(payload) },
    'Failed to save post.',
  );
}

export async function updateMemberPost(postId, payload) {
  return requestJson(
    `/api/member/posts/${encodeURIComponent(postId)}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    'Failed to update post.',
  );
}

export async function deleteMemberPost(postId) {
  return requestJson(
    `/api/member/posts/${encodeURIComponent(postId)}`,
    { method: 'DELETE' },
    'Failed to delete post.',
  );
}

export async function fetchAdminSiteContent() {
  return requestJson(
    '/api/admin/site-content',
    { method: 'GET' },
    'Failed to load portfolio content settings.',
  );
}

export async function saveAdminSiteSection(sectionKey, payload) {
  return requestJson(
    `/api/admin/site-content/${encodeURIComponent(sectionKey)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    'Failed to save portfolio section.',
  );
}

export async function deleteAdminSiteSection(sectionKey) {
  return requestJson(
    `/api/admin/site-content/${encodeURIComponent(sectionKey)}`,
    { method: 'DELETE' },
    'Failed to remove section override.',
  );
}

export async function fetchAdminPosts() {
  return requestJson('/api/admin/posts', { method: 'GET' }, 'Failed to load member posts.');
}

export async function moderateAdminPost(postId, payload) {
  return requestJson(
    `/api/admin/posts/${encodeURIComponent(postId)}/moderate`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    'Failed to update post status.',
  );
}

export async function deleteAdminPost(postId) {
  return requestJson(
    `/api/admin/posts/${encodeURIComponent(postId)}`,
    { method: 'DELETE' },
    'Failed to delete post.',
  );
}

export async function removeAdminUser(userId) {
  return requestJson(
    `/api/admin/users/${encodeURIComponent(userId)}`,
    { method: 'DELETE' },
    'Failed to remove user.',
  );
}

export async function fetchSuperAdminOverview() {
  return requestJson(
    '/api/superadmin/overview',
    { method: 'GET' },
    'Failed to load superadmin overview.',
  );
}

export async function fetchSuperAdminAuditLogs(filters = {}) {
  const params = new URLSearchParams();
  if (filters.action) params.set('action', filters.action);
  if (filters.actorRole) params.set('actorRole', filters.actorRole);
  if (filters.entityType) params.set('entityType', filters.entityType);
  if (filters.limit) params.set('limit', String(filters.limit));
  const qs = params.toString() ? `?${params.toString()}` : '';
  return requestJson(
    `/api/superadmin/audit-logs${qs}`,
    { method: 'GET' },
    'Failed to load audit logs.',
  );
}

export async function fetchSuperAdminRevisions(filters = {}) {
  const params = new URLSearchParams();
  if (filters.editorRole) params.set('editorRole', filters.editorRole);
  if (filters.unrevertedOnly) params.set('unrevertedOnly', 'true');
  const qs = params.toString() ? `?${params.toString()}` : '';
  return requestJson(
    `/api/superadmin/revisions${qs}`,
    { method: 'GET' },
    'Failed to load portfolio revisions.',
  );
}

export async function revertSuperAdminRevision(revisionId) {
  return requestJson(
    `/api/superadmin/revisions/${encodeURIComponent(revisionId)}/revert`,
    { method: 'POST' },
    'Failed to revert admin change.',
  );
}

export async function fetchSuperAdminDeleted() {
  return requestJson(
    '/api/superadmin/deleted',
    { method: 'GET' },
    'Failed to load deleted records.',
  );
}

export async function restoreDeletedItem(entityType, id) {
  return requestJson(
    '/api/superadmin/restore',
    { method: 'POST', body: JSON.stringify({ entityType, id }) },
    'Failed to restore item.',
  );
}

export async function purgeDeletedItem(entityType, id) {
  return requestJson(
    '/api/superadmin/purge',
    { method: 'DELETE', body: JSON.stringify({ entityType, id }) },
    'Failed to permanently delete item.',
  );
}
