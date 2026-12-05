import { cookies } from "next/headers";
import { COOKIE_NAME, createSessionToken, passwordMatches, sessionMaxAge } from "@/lib/auth";

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  if (typeof password !== "string" || !passwordMatches(password)) {
    // Slow down brute-force attempts.
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: "Incorrect password." }, { status: 401 });
  }
  const store = await cookies();
  store.set(COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: sessionMaxAge(),
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
  return Response.json({ ok: true });
}
