import { clearUserSession } from "@/lib/customer-auth";

export async function POST() {
  await clearUserSession();
  return Response.json({ ok: true });
}
