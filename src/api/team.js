import { resolveAchievementImageUrl } from '../shared/utils/navigation';
import { parseErrorPayload, requestJson } from './client';

export async function fetchTeamProfiles() {
  return requestJson('/api/team', { method: 'GET' }, 'Failed to load team directory.');
}

export async function fetchTeamProfileById(profileId) {
  return requestJson(
    `/api/team/${encodeURIComponent(profileId)}`,
    { method: 'GET' },
    'Failed to load team profile.',
  );
}

export async function fetchMyProfile() {
  return requestJson('/api/member/profile', { method: 'GET' }, 'Failed to load your profile.');
}

export async function updateMyProfile(payload) {
  return requestJson(
    '/api/member/profile',
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    'Failed to save profile.',
  );
}

export async function uploadMyProfilePhoto(blob) {
  const response = await fetch('/api/member/profile/photo', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': blob.type || 'application/octet-stream',
    },
    body: blob,
  });

  if (!response.ok) {
    const { message, code } = await parseErrorPayload(response, 'Failed to upload profile photo.');
    const error = new Error(message);
    error.status = response.status;
    if (code) error.code = code;
    throw error;
  }

  return response.json();
}

export async function uploadAchievementPhoto(blob, filename = 'achievement.jpg') {
  const safeName = typeof filename === 'string' && filename.trim() ? filename.trim() : 'achievement.jpg';
  const response = await fetch('/api/site/media', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': blob.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(safeName),
    },
    body: blob,
  });

  if (!response.ok) {
    const { message, code } = await parseErrorPayload(response, 'Failed to upload achievement photo.');
    const error = new Error(message);
    error.status = response.status;
    if (code) error.code = code;
    throw error;
  }

  const data = await response.json();
  if (data?.media?.url) {
    return {
      ...data,
      media: {
        ...data.media,
        url: resolveAchievementImageUrl(data.media.url),
      },
    };
  }
  return data;
}

export async function fetchAdminProfiles() {
  return requestJson('/api/admin/profiles', { method: 'GET' }, 'Failed to load team profiles.');
}

export async function updateAdminProfile(profileId, payload) {
  return requestJson(
    `/api/admin/profiles/${encodeURIComponent(profileId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    'Failed to update profile.',
  );
}
