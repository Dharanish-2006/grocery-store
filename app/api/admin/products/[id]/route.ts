import { isAdmin } from "@/lib/auth";
import { getSql } from "@/lib/db";

// Accepts any of: stock (absolute), stock_delta (relative), price_euros,
// low_stock_threshold, active. Only the fields sent are changed.
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const productId = Number(id);
  if (!Number.isInteger(productId)) return Response.json({ error: "Invalid id" }, { status: 400 });

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const has = (k: string) => b[k] !== undefined && b[k] !== null;

  const stock = has("stock") ? Number(b.stock) : null;
  const delta = has("stock_delta") ? Number(b.stock_delta) : null;
  const price = has("price_euros") ? Math.round(Number(b.price_euros) * 100) : null;
  const threshold = has("low_stock_threshold") ? Number(b.low_stock_threshold) : null;
  const active = typeof b.active === "boolean" ? b.active : null;

  if (
    (stock !== null && (!Number.isInteger(stock) || stock < 0)) ||
    (delta !== null && !Number.isInteger(delta)) ||
    (price !== null && (!Number.isFinite(price) || price < 0)) ||
    (threshold !== null && (!Number.isInteger(threshold) || threshold < 0))
  )
    return Response.json({ error: "Invalid values" }, { status: 400 });

  const sql = getSql();
  try {
    const rows = await sql`
      UPDATE products SET
        stock = COALESCE(${stock}::int, stock + COALESCE(${delta}::int, 0)),
        price_cents = COALESCE(${price}::int, price_cents),
        low_stock_threshold = COALESCE(${threshold}::int, low_stock_threshold),
        active = COALESCE(${active}::boolean, active)
      WHERE id = ${productId}
      RETURNING id`;
    if (rows.length === 0) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ ok: true });
  } catch (err) {
    if ((err as { code?: string })?.code === "23514")
      return Response.json({ error: "Stock cannot go below zero" }, { status: 409 });
    throw err;
  }
}
