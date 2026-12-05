export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";
export const OAUTH_COOKIE = "oauth_tx";
export const OAUTH_COOKIE_PATH = "/api/auth/google";

// The redirect URI sent to Google must match, character for character, one you
// registered in Google Cloud Console. Set APP_URL in production.
export function appOrigin(req: Request) {
  return (process.env.APP_URL || new URL(req.url).origin).replace(/\/+$/, "");
}

export function redirectUri(req: Request) {
  return `${appOrigin(req)}/api/auth/google/callback`;
}

export function googleConfigured() {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
