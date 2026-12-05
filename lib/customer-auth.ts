import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { cookies } from "next/headers";
import { getSql } from "@/lib/db";

export const SESSION_COOKIE = "session";
const SESSION_SECONDS = 60 * 60 * 24 * 30; // 30 days

export type SessionUser = { id: number; email: string; name: string };

/* ---------- passwords (scrypt, per-user random salt) ---------- */

const N = 2 ** 14, R = 8, P = 1, KEYLEN = 64;

function scrypt(password: string, salt: Buffer, opts: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) =>
    scryptCb(password, salt, KEYLEN, opts, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

let dummy: Promise<string> | null = null;

// Pass null when the account doesn't exist (or has no password) so the response
// time doesn't reveal whether an email is registered.
export async function verifyPassword(password: string, stored: string | null) {
  const hash = stored ?? (await (dummy ??= hashPassword("not-a-real-password")));
  const [scheme, n, r, p, salt, key] = hash.split("$");
  if (scheme !== "scrypt") return false;
  const expected = Buffer.from(key, "base64");
  const actual = await scrypt(password, Buffer.from(salt, "base64"), {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  });
  return stored !== null && actual.length === expected.length && timingSafeEqual(actual, expected);
}

/* ---------- input helpers ---------- */

export function normalizeEmail(v: unknown) {
  if (typeof v !== "string") return null;
  const e = v.trim().toLowerCase();
  return e.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : null;
}

/* ---------- session cookie: "<userId>.<expiry>.<hmac>" ---------- */

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set (16+ chars)");
  return s;
}

// The "user:" prefix keeps these tokens distinct from the admin cookie's.
function sign(payload: string) {
  return createHmac("sha256", secret()).update(`user:${payload}`).digest("hex");
}

function verifyToken(token: string | undefined): number | null {
  if (!token) return null;
  const [uid, exp, sig] = token.split(".");
  if (!uid || !exp || !sig) return null;
  const expected = sign(`${uid}.${exp}`);
  if (sig.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) <= Date.now() / 1000) return null;
  const id = Number(uid);
  return Number.isInteger(id) ? id : null;
}

export async function setUserSession(userId: number) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const store = await cookies();
  store.set(SESSION_COOKIE, `${userId}.${exp}.${sign(`${userId}.${exp}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax (not Strict) so you stay signed in when arriving from an external link.
    // Lax cookies are still not sent on cross-site POSTs, which covers CSRF.
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function clearUserSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

// Anonymous visitors (no cookie) never touch the database.
export async function getCurrentUser(): Promise<SessionUser | null> {
  const uid = verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (uid === null) return null;
  const rows = await getSql()`SELECT id, email, name FROM users WHERE id = ${uid}`;
  return rows[0] ? { id: rows[0].id, email: rows[0].email, name: rows[0].name } : null;
}
