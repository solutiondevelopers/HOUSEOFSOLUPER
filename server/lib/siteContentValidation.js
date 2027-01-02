import { z } from 'zod';
import { detectImageMimeType, isValidHttpOrHttpsUrl } from './profileValidation.js';

const CONTROL_CHAR_REGEX = /\p{Cc}/u;
const SAFE_STATIC_IMAGE_REGEX = /^\/images\/[a-zA-Z0-9._-]+$/;
const SAFE_COLLAB_LOGO_REGEX = /^\/images\/(?!.*\.\.)[a-zA-Z0-9._/-]+$/;
const SITE_MEDIA_URL_REGEX = /^\/api\/site\/media\/[a-zA-Z0-9_-]{4,64}(?:\?.*)?$/;

export const MAX_SITE_MEDIA_BYTES = 1024 * 1024; // 1 MB

export const SITE_SECTION_META = {
  hero: { title: 'Hero Banner & Headline' },
  notices: { title: 'Broadcast Feeds' },
  notes: { title: "Solupers' Notes & Center Ring Sticker" },
  initiatives: { title: 'Active Initiatives' },
  mission: { title: 'Our Mission Cards' },
  events: { title: 'Events Protocol' },
  clubAchievements: { title: 'Club Achievements Gallery' },
  clubSurveys: { title: 'Club Surveys Gallery' },
  legacyEras: { title: 'Presidential Map Eras' },
  legacyJourney: { title: 'Journey Timeline' },
  projects: { title: 'Projects Arsenal' },
  collaborations: { title: 'Collaborations & Community Network' },
};

export const SITE_SECTION_KEYS = Object.keys(SITE_SECTION_META);
export const BLOG_SECTIONS = ['blogs', 'studio', 'tracks', 'community'];
export const BLOG_STATUSES = ['DRAFT', 'SUBMITTED', 'PUBLISHED', 'REJECTED'];

export function isValidSiteImageUrl(rawValue) {
  if (typeof rawValue !== 'string') return false;
  const trimmed = rawValue.trim();
  if (!trimmed) return false;
  if (SAFE_STATIC_IMAGE_REGEX.test(trimmed)) return true;
  if (SITE_MEDIA_URL_REGEX.test(trimmed)) return true;
  return isValidHttpOrHttpsUrl(trimmed);
}

function safeText(label, minLen, maxLen, { allowNewlines = false } = {}) {
  return z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length >= minLen && v.length <= maxLen, {
      message: `${label} must be between ${minLen} and ${maxLen} characters.`,
    })
    .refine(
      (v) => {
        const cleaned = allowNewlines ? v.replace(/[\r\n\t]/g, '') : v;
        return !CONTROL_CHAR_REGEX.test(cleaned);
      },
      { message: `${label} contains invalid control characters.` },
    );
}

const imageRefSchema = z
  .string()
  .transform((v) => v.trim())
  .refine((v) => isValidSiteImageUrl(v), {
    message: 'Image must be an uploaded media URL, /images/... asset, or http(s) URL.',
  });

const heroDataSchema = z
  .object({
    line1: safeText('Hero line 1', 1, 60).optional(),
    line2: safeText('Hero line 2', 1, 60).optional(),
    subtitle: safeText('Hero subtitle', 1, 400, { allowNewlines: true }).optional(),
    primaryCtaLabel: safeText('Primary button label', 1, 60).optional(),
    secondaryCtaLabel: safeText('Secondary button label', 1, 60).optional(),
  })
  .strict();

const noticeItemSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Notice ID', 1, 40)]),
    title: safeText('Notice title', 1, 140),
    desc: safeText('Notice description', 1, 400, { allowNewlines: true }),
    date: safeText('Notice date', 1, 40),
    type: safeText('Notice type', 1, 32),
    image: imageRefSchema.optional(),
  })
  .strict();

const noticesDataSchema = z
  .object({
    primaryTitle: safeText('Primary feed title', 1, 80).optional(),
    secondaryTitle: safeText('Secondary feed title', 1, 80).optional(),
    items: z.array(noticeItemSchema).max(20).optional(),
    secondaryItems: z.array(noticeItemSchema).max(20).optional(),
  })
  .strict();

const noteCardSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Note ID', 1, 40)]).optional(),
    name: safeText('Author name', 1, 80),
    role: safeText('Author role', 1, 100),
    image: imageRefSchema,
    quote: safeText('Quote', 1, 400, { allowNewlines: true }),
  })
  .strict();

const notesDataSchema = z
  .object({
    centerStickerUrl: imageRefSchema.optional(),
    cards: z.array(noteCardSchema).min(1).max(16).optional(),
  })
  .strict();

const initiativeItemSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Initiative ID', 1, 40)]),
    title: safeText('Initiative title', 1, 100),
    category: safeText('Category', 1, 48),
    desc: safeText('Description', 1, 400, { allowNewlines: true }),
    image: imageRefSchema,
    achievement: safeText('Achievement label', 1, 80),
  })
  .strict();

const initiativesDataSchema = z
  .object({
    eyebrow: safeText('Eyebrow', 1, 80).optional(),
    title: safeText('Section title', 1, 100).optional(),
    items: z.array(initiativeItemSchema).max(20).optional(),
  })
  .strict();

const missionCardSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Mission ID', 1, 40)]).optional(),
    title: safeText('Goal title', 1, 120),
    desc: safeText('Goal description', 1, 600, { allowNewlines: true }),
    image: imageRefSchema,
    iconName: safeText('Icon name', 1, 40).optional(),
  })
  .strict();

const missionDataSchema = z
  .object({
    eyebrow: safeText('Eyebrow', 1, 80).optional(),
    title: safeText('Section title', 1, 100).optional(),
    cards: z.array(missionCardSchema).max(12).optional(),
  })
  .strict();

const eventItemSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Event ID', 1, 64)]),
    title: safeText('Event title', 1, 140),
    date: safeText('Event date', 1, 80),
    time: safeText('Event time', 1, 80),
    location: safeText('Event location', 1, 140),
    desc: safeText('Event description', 1, 1000, { allowNewlines: true }),
    tag: safeText('Event tag', 1, 40),
    image: imageRefSchema,
    status: safeText('Event status', 1, 60),
  })
  .strict();

const eventsDataSchema = z
  .object({
    items: z.array(eventItemSchema).max(50),
  })
  .strict();

const galleryVideoSchema = z
  .object({
    title: safeText('Video title', 0, 160).optional(),
    embedUrl: imageRefSchema,
    thumbnail: imageRefSchema,
  })
  .strict();

const galleryAlbumSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Album ID', 1, 80)]),
    title: safeText('Album title', 1, 160),
    desc: safeText('Album description', 0, 600, { allowNewlines: true }).optional().default(''),
    date: safeText('Album date', 0, 60).optional().default(''),
    location: safeText('Album location', 0, 140).optional().default(''),
    badge: safeText('Album badge', 0, 80).optional().default(''),
    badgeType: safeText('Badge type', 0, 32).optional(),
    cover: imageRefSchema,
    photos: z.array(imageRefSchema).min(1, 'At least one photo is required.').max(150),
    videos: z.array(galleryVideoSchema).max(30).optional(),
    sizeClass: safeText('Size class', 0, 120).optional(),
    icon: safeText('Icon name', 0, 40).optional(),
    driveFolderUrl: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => !v || isValidHttpOrHttpsUrl(v), {
        message: 'Drive folder URL must use http:// or https://.',
      })
      .optional(),
  })
  .strict();

const gallerySectionDataSchema = z
  .object({
    items: z.array(galleryAlbumSchema).max(50),
  })
  .strict();

const legacyEraSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Era ID', 1, 64)]).optional(),
    year: safeText('Era period', 1, 120),
    leader: safeText('Leader name(s)', 1, 160),
    role: safeText('Role', 1, 100),
    desc: safeText('Description', 1, 1000, { allowNewlines: true }),
  })
  .strict();

const legacyErasDataSchema = z
  .object({
    items: z.array(legacyEraSchema).min(1, 'At least one era is required.').max(50),
  })
  .strict();

const legacyJourneyItemSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Milestone ID', 1, 64)]).optional(),
    date: safeText('Date', 1, 80),
    title: safeText('Title', 1, 140),
    desc: safeText('Description', 1, 1000, { allowNewlines: true }),
    tag: safeText('Tag', 1, 60),
    iconName: safeText('Icon name', 0, 40).optional(),
  })
  .strict();

const legacyJourneyDataSchema = z
  .object({
    items: z.array(legacyJourneyItemSchema).min(1, 'At least one milestone is required.').max(100),
  })
  .strict();

const projectItemSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Project ID', 1, 64)]).optional(),
    title: safeText('Project title', 1, 120),
    desc: safeText('Project description', 1, 1000, { allowNewlines: true }),
    tags: z.array(safeText('Project tag', 1, 40)).max(15).default([]),
    image: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => !v || isValidSiteImageUrl(v), {
        message: 'Project image must be empty, an uploaded media URL, /images/... asset, or http(s) URL.',
      })
      .optional(),
    imageBg: safeText('Image background class', 0, 80).optional(),
    imageClass: safeText('Image class', 0, 200).optional(),
    imageStyle: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
    url: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => !v || isValidHttpOrHttpsUrl(v), {
        message: 'Project URL must use http:// or https://.',
      })
      .optional(),
    iconName: safeText('Icon name', 0, 40).optional(),
  })
  .strict();

const projectsDataSchema = z
  .object({
    items: z.array(projectItemSchema).max(50),
  })
  .strict();

const collabLogoSchema = z
  .string()
  .transform((v) => v.trim())
  .refine(
    (v) =>
      SAFE_COLLAB_LOGO_REGEX.test(v) ||
      SITE_MEDIA_URL_REGEX.test(v) ||
      isValidHttpOrHttpsUrl(v),
    {
      message: 'Logo must be an uploaded media URL, /images/... asset, or http(s) URL.',
    },
  );

const collaborationItemSchema = z
  .object({
    id: z.union([z.number().int().positive(), safeText('Collaboration ID', 1, 64)]).optional(),
    name: safeText('Collaboration name', 1, 100),
    subtitle: safeText('Subtitle', 0, 120).optional(),
    desc: safeText('Description', 1, 600, { allowNewlines: true }),
    logo: collabLogoSchema,
    logoAlt: safeText('Logo alt text', 0, 200).optional(),
    logoClassName: safeText('Logo class', 0, 120).optional(),
    url: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => !v || isValidHttpOrHttpsUrl(v), {
        message: 'Collaboration URL must use http:// or https://.',
      })
      .optional(),
  })
  .strict();

const collaborationsDataSchema = z
  .object({
    items: z.array(collaborationItemSchema).max(50),
  })
  .strict();

const SECTION_DATA_SCHEMAS = {
  hero: heroDataSchema,
  notices: noticesDataSchema,
  notes: notesDataSchema,
  initiatives: initiativesDataSchema,
  mission: missionDataSchema,
  events: eventsDataSchema,
  clubAchievements: gallerySectionDataSchema,
  clubSurveys: gallerySectionDataSchema,
  legacyEras: legacyErasDataSchema,
  legacyJourney: legacyJourneyDataSchema,
  projects: projectsDataSchema,
  collaborations: collaborationsDataSchema,
};

export function validateSectionUpdate(sectionKey, body) {
  if (!SITE_SECTION_KEYS.includes(sectionKey)) {
    return { valid: false, error: `Unknown section "${sectionKey}".` };
  }

  const outer = z
    .object({
      title: safeText('Section title', 1, 120).optional(),
      summary: safeText('Change summary', 1, 240).optional(),
      baselineData: z.record(z.string(), z.unknown()).optional(),
      data: z.record(z.string(), z.unknown()),
    })
    .strict()
    .safeParse(body);

  if (!outer.success) {
    return {
      valid: false,
      error: outer.error.issues?.[0]?.message || 'Invalid site content payload.',
    };
  }

  const dataSchema = SECTION_DATA_SCHEMAS[sectionKey];
  const dataParsed = dataSchema.safeParse(outer.data.data);
  if (!dataParsed.success) {
    return {
      valid: false,
      error: dataParsed.error.issues?.[0]?.message || `Invalid data for section "${sectionKey}".`,
    };
  }

  return {
    valid: true,
    title: outer.data.title || SITE_SECTION_META[sectionKey].title,
    summary: outer.data.summary || `Updated ${SITE_SECTION_META[sectionKey].title}`,
    baselineData: outer.data.baselineData || null,
    data: dataParsed.data,
  };
}

const optionalBlogSourceNameSchema = z
  .string()
  .transform((v) => v.trim())
  .refine((v) => v.length <= 120, {
    message: 'Source name must be at most 120 characters.',
  })
  .refine((v) => !CONTROL_CHAR_REGEX.test(v), {
    message: 'Source name contains invalid control characters.',
  })
  .transform((v) => (v ? v : null));

const optionalBlogSourceUrlSchema = z
  .string()
  .transform((v) => v.trim())
  .refine((v) => v.length <= 500, {
    message: 'Source URL must be at most 500 characters.',
  })
  .refine((v) => v === '' || isValidHttpOrHttpsUrl(v), {
    message: 'Source URL must use a valid http:// or https:// address.',
  })
  .transform((v) => (v ? v : null));

const blogTagsSchema = z
  .array(safeText('Tag', 1, 32))
  .max(6, 'You can add up to 6 tags.')
  .transform((arr) => {
    const seen = new Set();
    const out = [];
    for (const item of arr) {
      const key = item.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(item);
      }
    }
    return out;
  });

export const createBlogPostSchema = z
  .object({
    title: safeText('Post title', 3, 160),
    targetSection: z.enum(BLOG_SECTIONS).default('blogs'),
    summary: safeText('Summary', 5, 400, { allowNewlines: true }),
    content: safeText('Content', 10, 20000, { allowNewlines: true }),
    coverImageUrl: z
      .union([z.literal(''), imageRefSchema])
      .optional()
      .transform((val) => (val ? val : null)),
    sourceName: z.union([z.null(), optionalBlogSourceNameSchema]).optional().transform((v) => v ?? null),
    sourceUrl: z.union([z.null(), optionalBlogSourceUrlSchema]).optional().transform((v) => v ?? null),
    tags: blogTagsSchema.optional().default([]),
    status: z.enum(['DRAFT', 'SUBMITTED', 'PUBLISHED']).default('DRAFT'),
  })
  .strict();

export const updateBlogPostSchema = z
  .object({
    title: safeText('Post title', 3, 160).optional(),
    targetSection: z.enum(BLOG_SECTIONS).optional(),
    summary: safeText('Summary', 5, 400, { allowNewlines: true }).optional(),
    content: safeText('Content', 10, 20000, { allowNewlines: true }).optional(),
    coverImageUrl: z
      .union([z.literal(''), z.null(), imageRefSchema])
      .optional()
      .transform((val) => (val === undefined ? undefined : val || null)),
    sourceName: z.union([z.null(), optionalBlogSourceNameSchema]).optional(),
    sourceUrl: z.union([z.null(), optionalBlogSourceUrlSchema]).optional(),
    tags: blogTagsSchema.optional(),
    status: z.enum(['DRAFT', 'SUBMITTED', 'PUBLISHED']).optional(),
  })
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided.',
  });

export const moderateBlogPostSchema = z
  .object({
    status: z.enum(['DRAFT', 'SUBMITTED', 'PUBLISHED', 'REJECTED']),
    reviewNote: safeText('Review note', 0, 500, { allowNewlines: true }).optional(),
  })
  .strict();

export function makePostSlug(title) {
  const base = String(title || 'soluper-post')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 110);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || 'post'}-${suffix}`;
}

export function validateMediaUpload(buffer, rawFilename) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, error: 'Image file payload is required.' };
  }
  if (buffer.length > MAX_SITE_MEDIA_BYTES) {
    return { valid: false, error: 'Image file exceeds 1 MB limit.' };
  }
  const mimeType = detectImageMimeType(buffer);
  if (!mimeType) {
    return { valid: false, error: 'Image must be a valid JPEG, PNG, or WebP file.' };
  }
  const safeName = String(rawFilename || 'upload')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 120);
  return { valid: true, mimeType, filename: safeName || 'upload' };
}
