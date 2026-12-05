import { isAdmin } from "@/lib/auth";
import { getSql } from "@/lib/db";

const STATUSES = ["new", "preparing", "ready", "completed", "cancelled"];

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const orderId = Number(id);
  const { status } = (await req.json().catch(() => ({}))) as { status?: string };
  if (!Number.isInteger(orderId) || !status || !STATUSES.includes(status))
    return Response.json({ error: "Invalid request" }, { status: 400 });

  const sql = getSql();
  // Cancelling returns the reserved stock; cancelled orders can't be reopened.
  const rows = await sql`
    WITH o AS (
      UPDATE orders SET status = ${status}
      WHERE id = ${orderId} AND status <> 'cancelled' AND status <> ${status}
      RETURNING id
    ),
    restock AS (
      UPDATE products p SET stock = p.stock + oi.qty
      FROM order_items oi
      WHERE oi.order_id IN (SELECT id FROM o)
        AND oi.product_id = p.id
        AND ${status}::text = 'cancelled'
      RETURNING p.id
    )
    SELECT (SELECT COUNT(*) FROM o) AS updated`;
  return Response.json({ updated: Number(rows[0].updated) });
}
