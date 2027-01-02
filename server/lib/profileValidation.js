import { z } from 'zod';

const CONTROL_CHAR_REGEX = /\p{Cc}/u;
const SEEDED_IMAGE_PATH_REGEX = /^\/images\/[a-zA-Z0-9._-]+$/;
const SITE_MEDIA_URL_REGEX = /^\/api\/site\/media\/[a-zA-Z0-9_-]{4,64}(?:\?.*)?$/;

export const MAX_PHOTO_BYTES = 500 * 1024;
export const DEFAULT_CORE_COMPETENCIES = [
  'System Architecture',
  'Agile',
  'Problem Solving',
  'Team Leadership',
];

export const TEAM_SECTION_VALUES = ['Member', 'Jr.', 'Lead', 'Chief Lead', 'Past'];

export const LEAD_ROLE_VALUES = [
  'President',
  'Technical Lead',
  'Command Lead',
  'Documentation Lead',
  'Event Lead',
  'Research Lead',
  'Legal Lead',
  'Accountability Lead',
  'Finance Lead',
  'Media Lead',
];

export function resolveTeamSectionUpdate(teamSection) {
  if (teamSection === 'Past') {
    return { status: 'Past' };
  }
  return { status: 'Active', roleGroup: teamSection };
}

export const PROTECTED_PROFILE_FIELDS = [
  'id',
  'userId',
  'role',
  'roleGroup',
  'category',
  'status',
  'featured',
  'joined',
  'commits',
  'projects',
  'gradient',
  'orderIndex',
  'photoData',
  'photoMimeType',
  'photoUpdatedAt',
];

export const PROFILE_PUBLIC_SELECT = {
  id: true,
  orderIndex: true,
  name: true,
  role: true,
  category: true,
  status: true,
  roleGroup: true,
  image: true,
  bio: true,
  location: true,
  joined: true,
  commits: true,
  projects: true,
  skills: true,
  social: true,
  gradient: true,
  featured: true,
  personalAchievements: true,
  photoMimeType: true,
  updatedAt: true,
};

export const PROFILE_ADMIN_SELECT = {
  ...PROFILE_PUBLIC_SELECT,
  userId: true,
  user: {
    select: {
      id: true,
      username: true,
      displayName: true,
      role: true,
      isActive: true,
    },
  },
};

export function isValidHttpOrHttpsUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidAchievementImage(rawValue) {
  if (typeof rawValue !== 'string') return false;
  const trimmed = rawValue.trim();
  if (!trimmed) return true;
  if (SEEDED_IMAGE_PATH_REGEX.test(trimmed)) return true;
  if (SITE_MEDIA_URL_REGEX.test(trimmed)) return true;
  return isValidHttpOrHttpsUrl(trimmed);
}

function cleanTextSchema(label, minLen, maxLen, { allowNewlines = false } = {}) {
  return z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length >= minLen && val.length <= maxLen, {
      message: `${label} must be between ${minLen} and ${maxLen} characters.`,
    })
    .refine(
      (val) => {
        const sanitized = allowNewlines ? val.replace(/[\r\n\t]/g, '') : val;
        return !CONTROL_CHAR_REGEX.test(sanitized);
      },
      { message: `${label} contains invalid control characters.` },
    );
}

const optionalSocialUrlSchema = z
  .string()
  .transform((val) => val.trim())
  .refine((val) => val.length <= 300, {
    message: 'Social URL must be at most 300 characters.',
  })
  .refine((val) => val === '' || isValidHttpOrHttpsUrl(val), {
    message: 'Social links must use a valid http:// or https:// URL.',
  });

const optionalAchievementImageSchema = z
  .string()
  .transform((val) => val.trim())
  .refine((val) => val.length <= 500, {
    message: 'Achievement image URL must be at most 500 characters.',
  })
  .refine((val) => isValidAchievementImage(val), {
    message:
      'Achievement image must be empty, an uploaded media URL (/api/site/media/...), an http/https URL, or an /images/... path.',
  });

const skillSchema = z
  .object({
    name: cleanTextSchema('Skill name', 1, 50),
    level: z
      .number()
      .int('Skill level must be a whole number.')
      .min(0, 'Skill level must be between 0 and 100.')
      .max(100, 'Skill level must be between 0 and 100.'),
  })
  .strict();

const socialSchema = z
  .object({
    github: optionalSocialUrlSchema.optional(),
    linkedin: optionalSocialUrlSchema.optional(),
    twitter: optionalSocialUrlSchema.optional(),
  })
  .strict();

const achievementSchema = z
  .object({
    title: cleanTextSchema('Achievement title', 1, 120),
    desc: cleanTextSchema('Achievement description', 1, 500, { allowNewlines: true }),
    image: optionalAchievementImageSchema.optional().default(''),
  })
  .strict();

const coreCompetencySchema = cleanTextSchema('Core competency', 1, 50);

const coreCompetenciesArraySchema = z
  .array(coreCompetencySchema)
  .max(20, 'At most 20 core competencies are allowed.')
  .transform((items) => {
    const seen = new Set();
    const unique = [];
    for (const item of items) {
      const key = item.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    }
    return unique;
  });

export const memberProfilePatchSchema = z
  .object({
    name: cleanTextSchema('Profile name', 1, 80).optional(),
    bio: cleanTextSchema('Bio', 1, 2000, { allowNewlines: true }).optional(),
    location: cleanTextSchema('Location', 1, 120).optional(),
    teamSection: z.enum(TEAM_SECTION_VALUES).optional(),
    leadRole: z.enum(LEAD_ROLE_VALUES).optional(),
    skills: z.array(skillSchema).max(25, 'At most 25 skills are allowed.').optional(),
    coreCompetencies: coreCompetenciesArraySchema.optional(),
    social: socialSchema.optional(),
    personalAchievements: z
      .array(achievementSchema)
      .max(20, 'At most 20 achievements are allowed.')
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one editable profile field must be provided.',
  });

export const adminProfilePatchSchema = z
  .object({
    userId: z.string().trim().min(1).max(64).nullable().optional(),
    role: cleanTextSchema('Role', 1, 120).optional(),
    roleGroup: z.enum(['Chief Lead', 'Lead', 'Jr.', 'Member']).nullable().optional(),
    category: cleanTextSchema('Category', 1, 64).optional(),
    status: z.enum(['Active', 'Past']).optional(),
    featured: z.boolean().optional(),
    personalAchievements: z
      .array(achievementSchema)
      .max(20, 'At most 20 achievements are allowed.')
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one admin profile field must be provided.',
  });

export function hasProtectedProfileFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return false;
  }
  return PROTECTED_PROFILE_FIELDS.some((field) =>
    Object.prototype.hasOwnProperty.call(body, field),
  );
}

export function parseProfileIdParam(rawId) {
  const normalized = String(rawId || '').trim();
  if (!/^\d+$/.test(normalized)) return null;
  const parsed = Number(normalized);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

/**
 * Inspect leading file magic bytes to accept strictly JPEG, PNG, or WebP images.
 */
export function detectImageMimeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export function serializePublicProfile(record) {
  if (!record) return null;
  const socialObj =
    record.social && typeof record.social === 'object' && !Array.isArray(record.social)
      ? record.social
      : {};

  const rawCompetencies = Array.isArray(socialObj.coreCompetencies)
    ? socialObj.coreCompetencies
        .filter((item) => typeof item === 'string' && item.trim())
        .map((item) => item.trim())
    : undefined;

  return {
    id: record.id,
    name: record.name,
    role: record.role,
    category: record.category,
    status: record.status,
    roleGroup: record.roleGroup ?? undefined,
    image: record.image,
    bio: record.bio,
    location: record.location,
    joined: record.joined,
    commits: record.commits,
    projects: record.projects,
    skills: Array.isArray(record.skills) ? record.skills : [],
    ...(rawCompetencies !== undefined ? { coreCompetencies: rawCompetencies } : {}),
    social: {
      github: typeof socialObj.github === 'string' ? socialObj.github : '',
      linkedin: typeof socialObj.linkedin === 'string' ? socialObj.linkedin : '',
      twitter: typeof socialObj.twitter === 'string' ? socialObj.twitter : '',
    },
    gradient: record.gradient,
    featured: Boolean(record.featured),
    personalAchievements: Array.isArray(record.personalAchievements)
      ? record.personalAchievements
      : [],
    hasUploadedPhoto: Boolean(record.photoMimeType),
    updatedAt: record.updatedAt ?? null,
  };
}

export function serializeAdminProfile(record) {
  if (!record) return null;
  return {
    ...serializePublicProfile(record),
    userId: record.userId ?? null,
    linkedUser: record.user
      ? {
          id: record.user.id,
          username: record.user.username,
          displayName: record.user.displayName,
          role: record.user.role,
          isActive: record.user.isActive,
        }
      : null,
  };
}
