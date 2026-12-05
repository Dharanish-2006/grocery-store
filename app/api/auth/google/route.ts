import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import {
  GOOGLE_AUTH_URL,
  OAUTH_COOKIE,
  OAUTH_COOKIE_PATH,
  appOrigin,
  googleConfigured,
  redirectUri,
} from "@/lib/oauth";

// Step 1: send the browser to Google with a one-time state and a PKCE challenge.
export async function GET(req: Request) {
  const origin = appOrigin(req);
  if (!googleConfigured()) return Response.redirect(`${origin}/?auth_error=google_not_configured`, 302);

  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url"); // 64 chars, within RFC 7636's 43-128
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  // state + verifier live in a short-lived httpOnly cookie, readable only by the callback.
  (await cookies()).set(OAUTH_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // must be sent when Google redirects back (top-level GET)
    path: OAUTH_COOKIE_PATH,
    maxAge: 600,
  });

  const url = new URL(GOOGLE_AUTH_URL);
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(req),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return Response.redirect(url.toString(), 302);
}
