import { connection } from "next/server";
import { getSql } from "@/lib/db";

export async function GET() {
  await connection();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, category, price_cents, unit, image_url, stock
    FROM products
    WHERE active
    ORDER BY category, name`;
  return Response.json(
    { products: rows },
    // Short CDN cache keeps database wake-ups (and free-tier usage) low.
    { headers: { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30" } },
  );
}
