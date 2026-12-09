import { connection } from "next/server";
import { getSql } from "@/lib/db";

// Public: the shop front shows these photos. The ?v= in the URL changes on every upload,
// so the browser can keep each version forever.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return new Response("Not found", { status: 404 });

  const sql = getSql();
  const rows = await sql`
    SELECT content_type, encode(data, 'base64') AS b64
    FROM product_images WHERE product_id = ${id}`;
  if (rows.length === 0) return new Response("Not found", { status: 404 });

  return new Response(Buffer.from(rows[0].b64 as string, "base64"), {
    headers: {
      "Content-Type": rows[0].content_type as string,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
