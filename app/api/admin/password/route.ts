import { cookies } from "next/headers";
import {
  COOKIE_NAME,
  createSessionToken,
  isAdmin,
  passwordMatches,
  sessionCookieOptions,
  setAdminPassword,
} from "@/lib/auth";

const MIN_PASSWORD = 10;

// Change the admin password. Needs the current one, so a stolen session cookie is not enough.
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { current?: unknown; next?: unknown };
  const current = typeof b.current === "string" ? b.current : "";
  const next = typeof b.next === "string" ? b.next : "";

  if (!(await passwordMatches(current))) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return Response.json({ error: "The current password is not right." }, { status: 403 });
  }
  if (next.length < MIN_PASSWORD)
    return Response.json({ error: `Use at least ${MIN_PASSWORD} characters.` }, { status: 400 });
  if (next.length > 128) return Response.json({ error: "That password is too long." }, { status: 400 });
  if (next === current)
    return Response.json({ error: "Choose a password you have not used just now." }, { status: 400 });

  let hash: string;
  try {
    hash = await setAdminPassword(next);
  } catch {
    return Response.json(
      { error: "Could not save. Run the database setup script once, then try again." },
      { status: 500 },
    );
  }
  // Keep this device signed in; every other session is now invalid.
  (await cookies()).set(COOKIE_NAME, await createSessionToken(hash), sessionCookieOptions());
  return Response.json({ ok: true });
}
