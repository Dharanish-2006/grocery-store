import { isAdmin } from "@/lib/auth";
import { getSql } from "@/lib/db";

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const sql = getSql();

  const [orders, products, stats] = await Promise.all([
    sql`
      SELECT o.id, o.customer_name, o.phone, o.email, o.fulfilment, o.address, o.note,
             o.total_cents, o.status, o.created_at,
             COALESCE(json_agg(json_build_object(
               'name', i.name, 'unit_cents', i.unit_cents, 'qty', i.qty
             ) ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
      FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT 60`,
    sql`
      SELECT id, name, category, price_cents, unit, image_url, stock, low_stock_threshold, active
      FROM products ORDER BY category, name`,
    sql`
      WITH today AS (
        SELECT date_trunc('day', now() AT TIME ZONE 'Europe/Paris') AT TIME ZONE 'Europe/Paris' AS start
      )
      SELECT
        COUNT(*) FILTER (WHERE created_at >= (SELECT start FROM today) AND status <> 'cancelled') AS orders_today,
        COALESCE(SUM(total_cents) FILTER (WHERE created_at >= (SELECT start FROM today) AND status <> 'cancelled'), 0) AS revenue_today,
        COUNT(*) FILTER (WHERE status = 'new') AS new_orders
      FROM orders`,
  ]);

  return Response.json(
    { orders, products, stats: stats[0] },
    { headers: { "Cache-Control": "no-store" } },
  );
}
