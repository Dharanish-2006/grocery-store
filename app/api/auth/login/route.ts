import { getSql } from "@/lib/db";
import { normalizeEmail, setUserSession, verifyPassword } from "@/lib/customer-auth";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = normalizeEmail(b.email);
  const password = typeof b.password === "string" ? b.password : "";
  if (!email || password.length === 0 || password.length > 128)
    return Response.json({ error: "Incorrect email or password." }, { status: 401 });

  const rows = await getSql()`
    SELECT id, email, name, password_hash, google_sub FROM users WHERE email = ${email}`;
  const u = rows[0];

  // Always does one scrypt run, even for unknown emails.
  const ok = await verifyPassword(password, u?.password_hash ?? null);
  if (!u || !ok) {
    await new Promise((r) => setTimeout(r, 500)); // slow down guessing
    if (u && !u.password_hash && u.google_sub)
      return Response.json(
        { error: "This email is registered with Google. Use “Continue with Google”." },
        { status: 401 },
      );
    return Response.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  await setUserSession(u.id);
  return Response.json({ user: { id: u.id, email: u.email, name: u.name } });
}
