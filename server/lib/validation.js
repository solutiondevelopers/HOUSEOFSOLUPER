const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9._@-]{1,62}[a-z0-9])$/;
const CONTROL_CHAR_REGEX = /\p{Cc}/u;

/**
 * Normalize a username by trimming surrounding whitespace and lowercasing.
 */
export function normalizeUsername(rawUsername) {
  if (typeof rawUsername !== 'string') return '';
  return rawUsername.trim().toLowerCase();
}

/**
 * Validate username length (3-64), normalization, and allowed character set.
 * Allowed: lowercase ASCII letters, digits, `.`, `_`, `@`, `-` (no leading/trailing separator, no `..`).
 */
export function validateUsername(rawUsername) {
  if (typeof rawUsername !== 'string') {
    return { valid: false, error: 'Username must be a string.' };
  }

  const username = normalizeUsername(rawUsername);
  if (username.length < 3 || username.length > 64) {
    return { valid: false, error: 'Username must be between 3 and 64 characters.' };
  }

  if (username.includes('..')) {
    return { valid: false, error: 'Username cannot contain consecutive dots.' };
  }

  if (!USERNAME_REGEX.test(username)) {
    return {
      valid: false,
      error:
        'Username may contain only lowercase letters, digits, ".", "_", "@", or "-", and must start and end with a letter or digit.',
    };
  }

  return { valid: true, username };
}

/**
 * Validate a user's display name.
 */
export function validateDisplayName(rawDisplayName) {
  if (typeof rawDisplayName !== 'string') {
    return { valid: false, error: 'Display name must be a string.' };
  }

  const displayName = rawDisplayName.trim();
  if (displayName.length < 1 || displayName.length > 80) {
    return { valid: false, error: 'Display name must be between 1 and 80 characters.' };
  }

  if (CONTROL_CHAR_REGEX.test(displayName)) {
    return { valid: false, error: 'Display name contains invalid control characters.' };
  }

  return { valid: true, displayName };
}

/**
 * Enforce strong password policy for account provisioning and admin bootstrap.
 */
export function validatePasswordStrength(password, username = '') {
  if (typeof password !== 'string' || password.length === 0) {
    return { valid: false, error: 'Password is required.' };
  }

  if (password.length < 12 || password.length > 128) {
    return { valid: false, error: 'Password must be between 12 and 128 characters.' };
  }

  if (password.trim().length === 0) {
    return { valid: false, error: 'Password cannot be only whitespace.' };
  }

  const classes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length;

  const minClasses = password.length >= 16 ? 2 : 3;
  if (classes < minClasses) {
    return {
      valid: false,
      error:
        minClasses === 2
          ? 'Long passphrases (16+ chars) must include at least 2 character classes.'
          : 'Password must include at least 3 of: lowercase, uppercase, digits, and symbols.',
    };
  }

  const normalized = normalizeUsername(username);
  if (normalized.length >= 3 && password.toLowerCase().includes(normalized)) {
    return { valid: false, error: 'Password must not contain the username.' };
  }

  return { valid: true };
}
