import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getSql } from "@/lib/db";
import { setUserSession } from "@/lib/customer-auth";
import {
  GOOGLE_TOKEN_URL,
  GOOGLE_USERINFO_URL,
  OAUTH_COOKIE,
  OAUTH_COOKIE_PATH,
  appOrigin,
  googleConfigured,
  redirectUri,
} from "@/lib/oauth";

function safeEqual(a: string, b: string) {
  return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// Step 2: Google sends the user back here with ?code=...&state=...
export async function GET(req: Request) {
  const origin = appOrigin(req);
  const fail = (reason: string) => Response.redirect(`${origin}/?auth_error=${reason}`, 302);
  if (!googleConfigured()) return fail("google_not_configured");

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  // The transaction cookie is single-use: read it, then expire it immediately.
  const store = await cookies();
  const tx = store.get(OAUTH_COOKIE)?.value ?? "";
  store.set(OAUTH_COOKIE, "", { path: OAUTH_COOKIE_PATH, maxAge: 0 });
  const [savedState, verifier] = tx.split(".");

  if (url.searchParams.get("error") || !code || !state || !savedState || !verifier) return fail("google_failed");
  if (!safeEqual(state, savedState)) return fail("google_failed"); // CSRF / replay protection

  try {
    // Exchange the code (server-to-server) for an access token.
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri(req),
        grant_type: "authorization_code",
        code_verifier: verifier,
      }),
    });
    if (!tokenRes.ok) {
      console.error("google token exchange failed", tokenRes.status, await tokenRes.text());
      return fail("google_failed");
    }
    const { access_token } = (await tokenRes.json()) as { access_token?: string };
    if (!access_token) return fail("google_failed");

    const infoRes = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!infoRes.ok) return fail("google_failed");
    const info = (await infoRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    // Never trust an email Google hasn't verified: it could be used to take over an account.
    if (!info.sub || !info.email || info.email_verified !== true) return fail("google_unverified");
    const email = info.email.trim().toLowerCase();
    const name = (info.name || email.split("@")[0]).trim().slice(0, 80);

    // 1) known Google account -> use it
    // 2) same email already registered -> link Google to it and DROP its password
    //    (the email was never verified at sign-up, so a password set by someone else
    //    must not survive the real owner proving the address through Google)
    // 3) otherwise create a new account
    const rows = await getSql()`
      WITH s AS (SELECT id FROM users WHERE google_sub = ${info.sub}),
      ins AS (
        INSERT INTO users (email, name, google_sub)
        SELECT ${email}, ${name}, ${info.sub} WHERE NOT EXISTS (SELECT 1 FROM s)
        ON CONFLICT (email) DO UPDATE
          SET google_sub = EXCLUDED.google_sub, password_hash = NULL
          WHERE users.google_sub IS NULL
        RETURNING id
      )
      SELECT id FROM s UNION ALL SELECT id FROM ins`;
    if (!rows[0]) return fail("google_failed");

    await setUserSession(rows[0].id);
    return Response.redirect(`${origin}/?signed_in=1`, 302);
  } catch (err) {
    console.error("google callback failed", err);
    return fail("google_failed");
  }
}
