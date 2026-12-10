import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getSql } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/customer-auth";

export const COOKIE_NAME = "admin_session";
const SESSION_SECONDS = 60 * 60 * 12; // 12 hours

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set (16+ chars)");
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

// The admin password lives in the database once it has been changed in the app.
// Until then (or after a reset) ADMIN_PASSWORD from the environment is used.
async function storedHash(): Promise<string | null> {
  try {
    const rows = await getSql()`SELECT password_hash FROM admin_credentials WHERE id = 1`;
    return (rows[0]?.password_hash as string | undefined) ?? null;
  } catch {
    return null; // table not created yet
  }
}

// Short fingerprint of the current credential. Sessions carry it, so changing
// the password signs every other device out.
function fingerprint(hash: string | null) {
  return createHash("sha256").update(hash ?? `env:${process.env.ADMIN_PASSWORD ?? ""}`).digest("hex").slice(0, 16);
}

export async function passwordMatches(input: string) {
  const hash = await storedHash();
  if (hash) return verifyPassword(input, hash);
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  // Hash both so the buffers have equal length for timingSafeEqual.
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function setAdminPassword(next: string) {
  const hash = await hashPassword(next);
  await getSql()`
    INSERT INTO admin_credentials (id, password_hash, changed_at) VALUES (1, ${hash}, now())
    ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash, changed_at = now()`;
  return hash;
}

export async function createSessionToken(hash?: string | null) {
  const fp = fingerprint(hash === undefined ? await storedHash() : hash);
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = `${exp}.${fp}`;
  return `${payload}.${sign(payload)}`;
}

export function sessionMaxAge() {
  return SESSION_SECONDS;
}

async function tokenValid(token: string | undefined) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [exp, fp, sig] = parts;
  const expected = sign(`${exp}.${fp}`);
  if (sig.length !== expected.length) return false;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  if (!(Number(exp) > Date.now() / 1000)) return false;
  return fp === fingerprint(await storedHash());
}

export async function isAdmin() {
  const store = await cookies();
  return tokenValid(store.get(COOKIE_NAME)?.value);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: SESSION_SECONDS,
  };
}
