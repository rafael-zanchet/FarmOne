import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const SCRYPT_KEY_LENGTH = 64;
let dummyPasswordHash;

export const SESSION_COOKIE_NAME = "farmzero_session";
export const SESSION_DURATION_SECONDS = 7 * 24 * 60 * 60;
export const VERIFICATION_TOKEN_DURATION_HOURS = 24;

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function createVerificationToken() {
  return randomBytes(32).toString("base64url");
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(
    password,
    salt,
    SCRYPT_KEY_LENGTH,
    SCRYPT_OPTIONS,
  );

  return [
    "scrypt",
    SCRYPT_OPTIONS.N,
    SCRYPT_OPTIONS.r,
    SCRYPT_OPTIONS.p,
    salt.toString("base64url"),
    derivedKey.toString("base64url"),
  ].join("$");
}

export async function verifyPassword(password, encodedHash) {
  if (typeof encodedHash !== "string") {
    return false;
  }

  const parts = encodedHash.split("$");
  if (parts.length !== 6 || !parts[4] || !parts[5]) {
    return false;
  }

  const [algorithm, cost, blockSize, parallelization, encodedSalt, encodedKey] =
    parts;

  if (
    algorithm !== "scrypt" ||
    Number(cost) !== SCRYPT_OPTIONS.N ||
    Number(blockSize) !== SCRYPT_OPTIONS.r ||
    Number(parallelization) !== SCRYPT_OPTIONS.p
  ) {
    return false;
  }

  const salt = Buffer.from(encodedSalt, "base64url");
  const expectedKey = Buffer.from(encodedKey, "base64url");
  if (salt.length !== 16 || expectedKey.length !== SCRYPT_KEY_LENGTH) {
    return false;
  }

  const actualKey = await scrypt(
    password,
    salt,
    SCRYPT_KEY_LENGTH,
    SCRYPT_OPTIONS,
  );

  return timingSafeEqual(actualKey, expectedKey);
}

export async function verifyPasswordForUnknownUser(password) {
  dummyPasswordHash ??= hashPassword("not-a-real-user-password");
  return verifyPassword(password, await dummyPasswordHash);
}

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

export function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 12 &&
    password.length <= 128
  );
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  };
}
