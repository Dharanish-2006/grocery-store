import { isAdmin } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { MAX_IMAGE_BYTES, sniffImage } from "@/lib/image-type";
import { cloudinaryReady, deletePhoto, uploadPhoto } from "@/lib/cloudinary";

async function productId(ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const NOT_SET = "Photo storage is not set up. Add the Cloudinary keys to the environment.";

// Upload or replace the photo. The body is the raw image file; it is stored in Cloudinary.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = await productId(ctx);
  if (!id) return Response.json({ error: "Invalid id" }, { status: 400 });
  if (!cloudinaryReady()) return Response.json({ error: NOT_SET }, { status: 503 });

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0) return Response.json({ error: "No image received" }, { status: 400 });
  if (bytes.length > MAX_IMAGE_BYTES)
    return Response.json({ error: "That photo is too large. Try a smaller one." }, { status: 413 });
  const type = sniffImage(bytes);
  if (!type) return Response.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 415 });

  const sql = getSql();
  const exists = await sql`SELECT 1 FROM products WHERE id = ${id}`;
  if (exists.length === 0) return Response.json({ error: "Not found" }, { status: 404 });

  let up;
  try {
    up = await uploadPhoto(id, bytes, type);
  } catch {
    return Response.json({ error: "The photo could not be saved. Try again." }, { status: 502 });
  }
  await sql`UPDATE products SET image_url = ${up.url}, image_public_id = ${up.public_id} WHERE id = ${id}`;
  return Response.json({ image_url: up.url });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = await productId(ctx);
  if (!id) return Response.json({ error: "Invalid id" }, { status: 400 });
  const sql = getSql();
  const rows = await sql`SELECT image_public_id FROM products WHERE id = ${id}`;
  if (rows.length === 0) return Response.json({ error: "Not found" }, { status: 404 });
  const pid = rows[0].image_public_id as string | null;
  if (pid && cloudinaryReady()) {
    try { await deletePhoto(pid); } catch { /* the product still loses the photo */ }
  }
  await sql`UPDATE products SET image_url = NULL, image_public_id = NULL WHERE id = ${id}`;
  return Response.json({ ok: true });
}
