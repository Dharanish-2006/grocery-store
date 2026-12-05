import { getSql } from "@/lib/db";
import { getCurrentUser } from "@/lib/customer-auth";

type Body = {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  fulfilment?: unknown;
  address?: unknown;
  note?: unknown;
  items?: unknown;
};

function str(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user)
    return Response.json(
      { error: "Please sign in to place an order.", code: "auth_required" },
      { status: 401 },
    );

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const name = str(body.name, 80);
  const phone = str(body.phone, 25);
  const email = str(body.email, 120) || user.email;
  const address = str(body.address, 200);
  const note = str(body.note, 300);
  const fulfilment = body.fulfilment === "delivery" ? "delivery" : "pickup";

  if (name.length < 2) return Response.json({ error: "Name is required." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 6)
    return Response.json({ error: "Invalid phone number." }, { status: 400 });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return Response.json({ error: "Invalid email address." }, { status: 400 });
  if (fulfilment === "delivery" && address.length < 5)
    return Response.json({ error: "Delivery address is required." }, { status: 400 });

  // Merge duplicate product ids and validate quantities.
  const merged = new Map<number, number>();
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 60)
    return Response.json({ error: "Your cart is empty." }, { status: 400 });
  for (const raw of body.items) {
    const id = Number((raw as { id?: unknown })?.id);
    const qty = Number((raw as { qty?: unknown })?.qty);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 20)
      return Response.json({ error: "Invalid quantity." }, { status: 400 });
    merged.set(id, Math.min(20, (merged.get(id) ?? 0) + qty));
  }
  const items = [...merged.entries()].map(([id, qty]) => ({ id, qty }));

  const sql = getSql();

  // Every product must exist and be active.
  const found = await sql`
    SELECT id FROM products WHERE active AND id = ANY(${items.map((i) => i.id)}::int[])`;
  if (found.length !== items.length)
    return Response.json(
      { error: "A product is no longer available. Please refresh the page." },
      { status: 409 },
    );

  try {
    // One statement = one transaction. Stock is decremented, the order and its
    // lines are inserted, and the total is computed from DB prices. If stock
    // would go negative, the CHECK constraint aborts everything.
    const rows = await sql`
      WITH items AS (
        SELECT * FROM jsonb_to_recordset(${JSON.stringify(items)}::jsonb) AS t(id int, qty int)
      ),
      dec AS (
        UPDATE products p SET stock = p.stock - i.qty
        FROM items i WHERE p.id = i.id
        RETURNING p.id
      ),
      o AS (
        INSERT INTO orders (user_id, customer_name, phone, email, fulfilment, address, note, total_cents)
        VALUES (
          ${user.id}, ${name}, ${phone}, ${email}, ${fulfilment},
          ${fulfilment === "delivery" ? address : null}, ${note || null},
          (SELECT SUM(p.price_cents * i.qty) FROM items i JOIN products p ON p.id = i.id)
        )
        RETURNING id, total_cents
      ),
      oi AS (
        INSERT INTO order_items (order_id, product_id, name, unit_cents, qty)
        SELECT o.id, p.id, p.name, p.price_cents, i.qty
        FROM o, items i JOIN products p ON p.id = i.id
        RETURNING 1
      )
      SELECT o.id, o.total_cents, (SELECT COUNT(*) FROM dec) AS decremented FROM o`;
    return Response.json({ orderId: rows[0].id, total_cents: rows[0].total_cents }, { status: 201 });
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === "23514")
      return Response.json(
        { error: "Not enough stock for one of the products. Please adjust your cart." },
        { status: 409 },
      );
    console.error("order failed", err);
    return Response.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
