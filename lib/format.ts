export function euros(cents: number) {
  return new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export type Product = {
  id: number;
  name: string;
  category: string;
  price_cents: number;
  unit: string;
  emoji: string;
  image_url: string | null;
  stock: number;
  low_stock_threshold: number;
  active: boolean;
};

export type StoreProduct = Pick<
  Product,
  "id" | "name" | "category" | "price_cents" | "unit" | "stock" | "image_url"
>;

export type User = { id: number; email: string; name: string };

export type OrderItem = { name: string; unit_cents: number; qty: number };

export type Order = {
  id: number;
  customer_name: string;
  phone: string;
  email: string | null;
  fulfilment: "pickup" | "delivery";
  address: string | null;
  note: string | null;
  total_cents: number;
  status: "new" | "preparing" | "ready" | "completed" | "cancelled";
  created_at: string;
  items: OrderItem[];
};
