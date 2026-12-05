export function euros(cents: number) {
  return new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
}

export type Product = {
  id: number;
  name: string;
  category: string;
  price_cents: number;
  unit: string;
  emoji: string;
  stock: number;
  low_stock_threshold: number;
  active: boolean;
};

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
