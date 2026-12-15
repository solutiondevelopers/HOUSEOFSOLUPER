import argon2 from 'argon2';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 1,
};

let cachedDummyHash = null;

/**
 * Hash a plaintext password using Argon2id.
 */
export async function hashPassword(plainPassword) {
  return argon2.hash(plainPassword, ARGON2_OPTIONS);
}

/**
 * Verify a plaintext password against a stored Argon2id hash.
 */
export async function verifyPassword(storedHash, plainPassword) {
  if (!storedHash || typeof plainPassword !== 'string') {
    return false;
  }
  try {
    return await argon2.verify(storedHash, plainPassword);
  } catch {
    return false;
  }
}

/**
 * Perform a dummy Argon2id verification so unknown-user logins take comparable time.
 */
export async function verifyDummyPassword(plainPassword) {
  if (!cachedDummyHash) {
    cachedDummyHash = await hashPassword('dummy-constant-time-verification-pad');
  }
  await verifyPassword(cachedDummyHash, typeof plainPassword === 'string' ? plainPassword : '');
}
