import { connection } from "next/server";
import { getCurrentUser } from "@/lib/customer-auth";

export async function GET() {
  await connection(); // per-request: never prerender or share this response
  let user = null;
  try {
    user = await getCurrentUser();
  } catch (err) {
    console.error("me failed", err);
  }
  return Response.json(
    { user, googleEnabled: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
