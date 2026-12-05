import { getSql } from "@/lib/db";
import { hashPassword, normalizeEmail, setUserSession } from "@/lib/customer-auth";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 80) : "";
  const email = normalizeEmail(b.email);
  const password = typeof b.password === "string" ? b.password : "";

  if (name.length < 2) return Response.json({ error: "Please enter your name." }, { status: 400 });
  if (!email) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  // Upper bound stops someone submitting huge passwords to burn CPU.
  if (password.length < 8 || password.length > 128)
    return Response.json({ error: "Password must be 8 to 128 characters." }, { status: 400 });

  const hash = await hashPassword(password);
  try {
    const rows = await getSql()`
      INSERT INTO users (email, name, password_hash) VALUES (${email}, ${name}, ${hash})
      RETURNING id`;
    await setUserSession(rows[0].id);
    return Response.json({ user: { id: rows[0].id, email, name } }, { status: 201 });
  } catch (err) {
    if ((err as { code?: string })?.code === "23505")
      return Response.json(
        { error: "An account with this email already exists. Try signing in." },
        { status: 409 },
      );
    console.error("register failed", err);
    return Response.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
