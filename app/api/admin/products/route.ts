import { isAdmin } from "@/lib/auth";
import { getSql } from "@/lib/db";

export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 80) : "";
  const category = typeof b.category === "string" && b.category.trim() ? b.category.trim().slice(0, 40) : "Other";
  const unit = typeof b.unit === "string" && b.unit.trim() ? b.unit.trim().slice(0, 20) : "each";
  // Optional photo: only http(s) URLs are accepted.
  const rawImage = typeof b.image_url === "string" ? b.image_url.trim().slice(0, 500) : "";
  const imageUrl = /^https?:\/\/\S+$/i.test(rawImage) ? rawImage : null;
  const price = Math.round(Number(b.price_euros) * 100);
  const stock = Number(b.stock ?? 0);
  if (!name || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0)
    return Response.json({ error: "Invalid product" }, { status: 400 });

  const sql = getSql();
  const rows = await sql`
    INSERT INTO products (name, category, price_cents, unit, image_url, stock)
    VALUES (${name}, ${category}, ${price}, ${unit}, ${imageUrl}, ${stock})
    RETURNING id`;
  return Response.json({ id: rows[0].id }, { status: 201 });
}
