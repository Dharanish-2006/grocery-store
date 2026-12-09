import { isAdmin } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { MAX_IMAGE_BYTES, sniffImage } from "@/lib/image-type";

async function productId(ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Upload or replace the photo. The body is the raw image file.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = await productId(ctx);
  if (!id) return Response.json({ error: "Invalid id" }, { status: 400 });

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0) return Response.json({ error: "No image received" }, { status: 400 });
  if (bytes.length > MAX_IMAGE_BYTES)
    return Response.json({ error: "That photo is too large. Try a smaller one." }, { status: 413 });
  const type = sniffImage(bytes);
  if (!type) return Response.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 415 });

  const version = String(Date.now());
  const sql = getSql();
  const rows = await sql`
    WITH up AS (
      INSERT INTO product_images (product_id, content_type, data)
      SELECT id, ${type}::text, decode(${Buffer.from(bytes).toString("base64")}::text, 'base64')
      FROM products WHERE id = ${id}
      ON CONFLICT (product_id) DO UPDATE
        SET content_type = EXCLUDED.content_type, data = EXCLUDED.data, updated_at = now()
      RETURNING product_id
    )
    UPDATE products
    SET image_url = '/api/products/' || id::text || '/image?v=' || ${version}::text
    WHERE id IN (SELECT product_id FROM up)
    RETURNING image_url`;
  if (rows.length === 0) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ image_url: rows[0].image_url });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = await productId(ctx);
  if (!id) return Response.json({ error: "Invalid id" }, { status: 400 });
  const sql = getSql();
  const rows = await sql`
    WITH gone AS (DELETE FROM product_images WHERE product_id = ${id})
    UPDATE products SET image_url = NULL WHERE id = ${id} RETURNING id`;
  if (rows.length === 0) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ ok: true });
}
