"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { euros, type Order, type Product } from "@/lib/format";

type Stats = { orders_today: string; revenue_today: string; new_orders: string };
type Data = { orders: Order[]; products: Product[]; stats: Stats };

const POLL_MS = 8000;

const STATUS_LABEL: Record<Order["status"], string> = {
  new: "New",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};
const STATUS_COLOR: Record<Order["status"], string> = {
  new: "bg-blue-100 text-blue-800",
  preparing: "bg-amber-100 text-amber-800",
  ready: "bg-green-100 text-green-800",
  completed: "bg-neutral-200 text-neutral-700",
  cancelled: "bg-red-100 text-red-700",
};
const NEXT: Partial<Record<Order["status"], Order["status"]>> = {
  new: "preparing",
  preparing: "ready",
  ready: "completed",
};

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [flash, setFlash] = useState(false);
  const [tab, setTab] = useState<"orders" | "stock">("orders");
  const knownMax = useRef<number | null>(null);

  const beep = useCallback(() => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.frequency.value = 880;
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {}
  }, []);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    if (!res.ok) return;
    const d: Data = await res.json();
    setAuthed(true);
    setData(d);
    setUpdatedAt(new Date());

    const maxId = d.orders.reduce((m, o) => Math.max(m, o.id), 0);
    if (knownMax.current !== null && maxId > knownMax.current) {
      setFlash(true);
      beep();
      setTimeout(() => setFlash(false), 4000);
    }
    knownMax.current = maxId;
  }, [beep]);

  // Poll only while the tab is visible: keeps free-tier usage low.
  useEffect(() => {
    load();
    const tick = () => {
      if (document.visibilityState === "visible") load();
    };
    const t = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [load]);

  useEffect(() => {
    const n = Number(data?.stats.new_orders ?? 0);
    document.title = n > 0 ? `(${n}) Dashboard` : "Dashboard";
  }, [data]);

  if (authed === null) return <p className="p-8 text-center text-neutral-500">Loading…</p>;
  if (!authed) return <Login onDone={load} />;
  if (!data) return null;

  const low = data.products.filter((p) => p.active && p.stock <= p.low_stock_threshold);

  async function api(url: string, method: string, body: unknown) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      alert(e.error || "Error");
    }
    await load();
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 p-3">
          <h1 className="font-bold">📊 Dashboard</h1>
          <span className="flex items-center gap-1 text-xs text-neutral-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
            Live · {updatedAt?.toLocaleTimeString("en-GB")}
          </span>
          <a href="/" className="ml-auto text-sm text-green-800 underline">
            View shop
          </a>
          <button
            className="text-sm text-neutral-500"
            onClick={async () => {
              await fetch("/api/admin/login", { method: "DELETE" });
              setAuthed(false);
              setData(null);
            }}
          >
            Log out
          </button>
        </div>
      </header>

      {flash && (
        <div className="bg-blue-600 p-2 text-center text-sm font-medium text-white">
          🔔 New order received!
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-4 p-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Orders today" value={data.stats.orders_today} />
          <Stat label="Revenue today" value={euros(Number(data.stats.revenue_today))} />
          <Stat label="To process" value={data.stats.new_orders} highlight={Number(data.stats.new_orders) > 0} />
          <Stat label="Low stock" value={String(low.length)} highlight={low.length > 0} warn />
        </div>

        {low.length > 0 && (
          <div className="rounded-xl border border-orange-300 bg-orange-50 p-3 text-sm">
            <div className="font-semibold text-orange-800">⚠️ Low stock — time to reorder</div>
            <div className="mt-1 flex flex-wrap gap-2">
              {low.map((p) => (
                <span key={p.id} className="rounded-full bg-white px-2 py-0.5 text-orange-900">
                  {p.emoji} {p.name} : <b>{p.stock}</b>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          {(["orders", "stock"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium ${tab === t ? "bg-green-700 text-white" : "border bg-white"}`}
            >
              {t === "orders" ? "Orders" : "Inventory"}
            </button>
          ))}
        </div>

        {tab === "orders" ? (
          <div className="space-y-3">
            {data.orders.length === 0 && <p className="p-6 text-center text-neutral-500">No orders yet.</p>}
            {data.orders.map((o) => (
              <OrderCard
                key={o.id}
                order={o}
                onStatus={(status) => api(`/api/admin/orders/${o.id}`, "PATCH", { status })}
              />
            ))}
          </div>
        ) : (
          <Inventory products={data.products} api={api} />
        )}
      </main>
    </div>
  );
}

function Stat(props: { label: string; value: string; highlight?: boolean; warn?: boolean }) {
  return (
    <div className={`rounded-xl border bg-white p-3 ${props.highlight ? (props.warn ? "border-orange-400" : "border-blue-400") : ""}`}>
      <div className="text-xs text-neutral-500">{props.label}</div>
      <div className="text-2xl font-bold">{props.value}</div>
    </div>
  );
}

function OrderCard({ order: o, onStatus }: { order: Order; onStatus: (s: Order["status"]) => void }) {
  const next = NEXT[o.status];
  return (
    <div className="rounded-xl border bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">#{o.id}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span>
        <span className="text-xs text-neutral-500">
          {new Date(o.created_at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}
        </span>
        <span className="ml-auto font-semibold">{euros(o.total_cents)}</span>
      </div>
      <div className="mt-1 text-sm">
        {o.customer_name} ·{" "}
        <a className="text-green-800 underline" href={`tel:${o.phone}`}>
          {o.phone}
        </a>{" "}
        · {o.fulfilment === "delivery" ? `🚚 ${o.address}` : "🏪 Pickup"}
      </div>
      <ul className="mt-2 text-sm text-neutral-700">
        {o.items.map((i, idx) => (
          <li key={idx}>
            {i.qty} × {i.name}
          </li>
        ))}
      </ul>
      {o.note && <div className="mt-1 text-sm italic text-neutral-500">“{o.note}”</div>}
      {o.status !== "completed" && o.status !== "cancelled" && (
        <div className="mt-3 flex gap-2">
          {next && (
            <button className="rounded-lg bg-green-700 px-3 py-1.5 text-sm text-white" onClick={() => onStatus(next)}>
              → {STATUS_LABEL[next]}
            </button>
          )}
          <button
            className="rounded-lg border px-3 py-1.5 text-sm text-red-700"
            onClick={() => confirm(`Cancel order #${o.id}? Its stock will be returned.`) && onStatus("cancelled")}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

function Inventory(props: {
  products: Product[];
  api: (url: string, method: string, body: unknown) => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", category: "", price_euros: "", unit: "", emoji: "", stock: "0" });
  const input = "rounded-lg border px-2 py-1.5 text-sm";

  return (
    <div className="space-y-3">
      <button className="rounded-lg border bg-white px-3 py-1.5 text-sm" onClick={() => setAdding(!adding)}>
        + New product
      </button>
      {adding && (
        <form
          className="grid grid-cols-2 gap-2 rounded-xl border bg-white p-3 md:grid-cols-6"
          onSubmit={async (e) => {
            e.preventDefault();
            await props.api("/api/admin/products", "POST", { ...form, stock: Number(form.stock) });
            setForm({ name: "", category: "", price_euros: "", unit: "", emoji: "", stock: "0" });
            setAdding(false);
          }}
        >
          <input className={`${input} col-span-2`} placeholder="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className={input} placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <input className={input} placeholder="Price (€)" required inputMode="decimal" value={form.price_euros} onChange={(e) => setForm({ ...form, price_euros: e.target.value.replace(",", ".") })} />
          <input className={input} placeholder="Unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          <input className={input} placeholder="Emoji" value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} />
          <input className={input} placeholder="Stock" type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          <button className="col-span-2 rounded-lg bg-green-700 py-1.5 text-sm text-white md:col-span-1">Add</button>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100 text-left text-xs text-neutral-500">
            <tr>
              <th className="p-2">Product</th>
              <th className="p-2">Price</th>
              <th className="p-2">Stock</th>
              <th className="p-2">Alert at</th>
              <th className="p-2">For sale</th>
            </tr>
          </thead>
          <tbody>
            {props.products.map((p) => {
              const low = p.stock <= p.low_stock_threshold;
              return (
                <tr key={p.id} className={`border-t ${p.active ? "" : "opacity-50"}`}>
                  <td className="p-2">
                    {p.emoji} {p.name}
                    <div className="text-xs text-neutral-500">{p.category}</div>
                  </td>
                  <td className="p-2">
                    <InlineNumber
                      value={p.price_cents / 100}
                      step={0.01}
                      format={(v) => euros(Math.round(v * 100))}
                      onSave={(v) => props.api(`/api/admin/products/${p.id}`, "PATCH", { price_euros: v })}
                    />
                  </td>
                  <td className="p-2">
                    <div className="flex items-center gap-1">
                      <button className="rounded border px-2" onClick={() => props.api(`/api/admin/products/${p.id}`, "PATCH", { stock_delta: -1 })}>−</button>
                      <span className={`w-10 text-center font-semibold ${low ? "text-orange-600" : ""}`}>{p.stock}</span>
                      <button className="rounded border px-2" onClick={() => props.api(`/api/admin/products/${p.id}`, "PATCH", { stock_delta: 1 })}>+</button>
                      <button className="rounded border px-2 text-xs" onClick={() => props.api(`/api/admin/products/${p.id}`, "PATCH", { stock_delta: 10 })}>+10</button>
                    </div>
                  </td>
                  <td className="p-2">
                    <InlineNumber
                      value={p.low_stock_threshold}
                      step={1}
                      format={(v) => String(v)}
                      onSave={(v) => props.api(`/api/admin/products/${p.id}`, "PATCH", { low_stock_threshold: v })}
                    />
                  </td>
                  <td className="p-2">
                    <input type="checkbox" checked={p.active} onChange={(e) => props.api(`/api/admin/products/${p.id}`, "PATCH", { active: e.target.checked })} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InlineNumber(props: {
  value: number;
  step: number;
  format: (v: number) => string;
  onSave: (v: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  if (!editing)
    return (
      <button
        className="underline decoration-dotted"
        onClick={() => {
          setText(String(props.value));
          setEditing(true);
        }}
      >
        {props.format(props.value)}
      </button>
    );
  const commit = () => {
    const v = Number(text.replace(",", "."));
    setEditing(false);
    if (Number.isFinite(v) && v >= 0 && v !== props.value) props.onSave(v);
  };
  return (
    <input
      autoFocus
      className="w-20 rounded border px-1 py-0.5"
      type="number"
      step={props.step}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setEditing(false);
      }}
    />
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 p-4">
      <form
        className="w-full max-w-sm space-y-3 rounded-xl border bg-white p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const res = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          });
          setBusy(false);
          if (res.ok) onDone();
          else setError((await res.json().catch(() => ({}))).error || "Error");
        }}
      >
        <h1 className="text-lg font-bold">Store manager</h1>
        <input
          type="password"
          autoFocus
          className="w-full rounded-lg border px-3 py-2"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-green-700 py-2 font-medium text-white disabled:opacity-50">
          {busy ? "…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
