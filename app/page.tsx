"use client";

import { useEffect, useMemo, useState } from "react";
import { euros, type Product } from "@/lib/format";

type Cart = Record<number, number>;
type User = { id: number; email: string; name: string };

const AUTH_ERRORS: Record<string, string> = {
  google_failed: "Google sign-in didn't complete. Please try again.",
  google_unverified: "Your Google email address isn't verified, so we can't use it.",
  google_not_configured: "Google sign-in isn't set up for this store yet.",
};
type StoreProduct = Pick<
  Product,
  "id" | "name" | "category" | "price_cents" | "unit" | "emoji" | "stock"
>;

export default function Storefront() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Cart>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [done, setDone] = useState<{ id: number; total: number } | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [notice, setNotice] = useState("");

  // Load products, restore cart.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cart");
      if (saved) setCart(JSON.parse(saved));
    } catch {}
    // Returning from Google: reopen the cart, or show why sign-in failed.
    const params = new URLSearchParams(window.location.search);
    const authError = params.get("auth_error");
    if (params.has("signed_in") || authError) {
      if (authError) setNotice(AUTH_ERRORS[authError] ?? "Sign-in failed. Please try again.");
      if (params.has("signed_in")) setCartOpen(true);
      window.history.replaceState(null, "", "/");
    }
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user);
        setGoogleEnabled(!!d.googleEnabled);
      })
      .catch(() => {});
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => setProducts(d.products))
      .catch(() => setError("Couldn't load products."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(products.map((p) => p.category)))],
    [products],
  );
  const visible = products.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      p.name.toLowerCase().includes(query.toLowerCase()),
  );

  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ product: byId.get(Number(id)), qty }))
    .filter((l): l is { product: StoreProduct; qty: number } => !!l.product && l.qty > 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.qty * l.product.price_cents, 0);

  function setQty(p: StoreProduct, qty: number) {
    const clamped = Math.max(0, Math.min(qty, p.stock, 20));
    setCart((c) => {
      const next = { ...c };
      if (clamped === 0) delete next[p.id];
      else next[p.id] = clamped;
      return next;
    });
  }

  if (done) {
    return (
      <main className="mx-auto max-w-lg p-8 text-center">
        <div className="text-6xl">✅</div>
        <h1 className="mt-4 text-2xl font-bold">Thanks for your order!</h1>
        <p className="mt-2 text-neutral-600">
          Order #{done.id} · {euros(done.total)}. The store will call you to confirm.
          Payment is taken on pickup or delivery.
        </p>
        <button
          className="mt-6 rounded-lg bg-green-700 px-5 py-2 font-medium text-white"
          onClick={() => {
            setDone(null);
            window.location.reload();
          }}
        >
          Back to the shop
        </button>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="sticky top-0 z-10 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 p-3">
          <h1 className="text-lg font-bold text-green-800">🛒 Neighbourhood Grocer</h1>
          <input
            className="ml-auto w-40 rounded-lg border px-3 py-1.5 text-sm sm:w-64"
            placeholder="Search…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            className="relative rounded-lg bg-green-700 px-3 py-1.5 text-sm font-medium text-white"
            onClick={() => setCartOpen(true)}
          >
            Cart
            {count > 0 && (
              <span className="ml-2 rounded-full bg-white px-2 text-xs text-green-800">
                {count}
              </span>
            )}
          </button>
          {user ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden max-w-[10rem] truncate text-neutral-600 sm:inline" title={user.email}>
                {user.name}
              </span>
              <button
                className="text-neutral-500 underline"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  setUser(null);
                }}
              >
                Log out
              </button>
            </div>
          ) : (
            <button className="rounded-lg border px-3 py-1.5 text-sm" onClick={() => setAuthOpen(true)}>
              Sign in
            </button>
          )}
        </div>
        <div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-3 pb-3">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`whitespace-nowrap rounded-full border px-3 py-1 text-sm ${
                category === c ? "border-green-700 bg-green-700 text-white" : "bg-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      {notice && (
        <div className="flex justify-center gap-3 bg-red-50 p-2 text-sm text-red-700">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}

      <main className="mx-auto max-w-5xl p-3">
        {loading && <p className="p-6 text-center text-neutral-500">Loading…</p>}
        {error && <p className="p-6 text-center text-red-600">{error}</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {visible.map((p) => {
            const qty = cart[p.id] ?? 0;
            const out = p.stock <= 0;
            return (
              <div key={p.id} className="flex flex-col rounded-xl border bg-white p-3">
                <div className="text-4xl">{p.emoji}</div>
                <div className="mt-2 text-sm font-semibold leading-tight">{p.name}</div>
                <div className="text-xs text-neutral-500">
                  {euros(p.price_cents)} / {p.unit}
                </div>
                <div className="mt-auto pt-3">
                  {out ? (
                    <span className="text-sm text-red-600">Out of stock</span>
                  ) : qty === 0 ? (
                    <button
                      className="w-full rounded-lg bg-green-700 py-1.5 text-sm font-medium text-white"
                      onClick={() => setQty(p, 1)}
                    >
                      Add
                    </button>
                  ) : (
                    <Stepper qty={qty} onChange={(q) => setQty(p, q)} />
                  )}
                  {!out && p.stock <= 5 && (
                    <div className="mt-1 text-xs text-orange-600">Only {p.stock} left</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {!loading && visible.length === 0 && (
          <p className="p-6 text-center text-neutral-500">No products found.</p>
        )}
      </main>

      {cartOpen && (
        <div className="fixed inset-0 z-20 flex justify-end bg-black/40" onClick={() => setCartOpen(false)}>
          <aside
            className="flex h-full w-full max-w-md flex-col bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Your cart</h2>
              <button onClick={() => setCartOpen(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
              {lines.length === 0 && <p className="text-neutral-500">Your cart is empty.</p>}
              {lines.map(({ product: p, qty }) => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="text-2xl">{p.emoji}</span>
                  <div className="flex-1 text-sm">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-neutral-500">{euros(p.price_cents * qty)}</div>
                  </div>
                  <Stepper qty={qty} onChange={(q) => setQty(p, q)} />
                </div>
              ))}
            </div>
            <div className="border-t pt-3">
              <div className="flex justify-between font-semibold">
                <span>Total (VAT included)</span>
                <span>{euros(total)}</span>
              </div>
              <button
                disabled={lines.length === 0}
                className="mt-3 w-full rounded-lg bg-green-700 py-2.5 font-medium text-white disabled:opacity-40"
                onClick={() => {
                  if (!user) {
                    setAuthOpen(true); // ordering requires an account
                    return;
                  }
                  setCartOpen(false);
                  setCheckout(true);
                }}
              >
                {user ? "Checkout" : "Sign in to check out"}
              </button>
            </div>
          </aside>
        </div>
      )}

      {checkout && user && (
        <CheckoutModal
          user={user!}
          onAuthRequired={() => {
            setUser(null);
            setCheckout(false);
            setAuthOpen(true);
          }}
          total={total}
          items={lines.map((l) => ({ id: l.product.id, qty: l.qty }))}
          onClose={() => setCheckout(false)}
          onDone={(id, t) => {
            setCart({});
            setCheckout(false);
            setDone({ id, total: t });
          }}
        />
      )}

      {authOpen && (
        <AuthModal
          googleEnabled={googleEnabled}
          onClose={() => setAuthOpen(false)}
          onDone={(u) => {
            setUser(u);
            setAuthOpen(false);
            if (cartOpen && count > 0) {
              setCartOpen(false);
              setCheckout(true);
            }
          }}
        />
      )}
    </div>
  );
}

function Stepper({ qty, onChange }: { qty: number; onChange: (q: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-lg border">
      <button className="px-3 py-1" onClick={() => onChange(qty - 1)} aria-label="Decrease">
        −
      </button>
      <span className="text-sm font-medium">{qty}</span>
      <button className="px-3 py-1" onClick={() => onChange(qty + 1)} aria-label="Increase">
        +
      </button>
    </div>
  );
}

function CheckoutModal(props: {
  user: User;
  onAuthRequired: () => void;
  total: number;
  items: { id: number; qty: number }[];
  onClose: () => void;
  onDone: (orderId: number, total: number) => void;
}) {
  const [form, setForm] = useState({
    name: props.user.name,
    phone: "",
    email: props.user.email,
    fulfilment: "pickup",
    address: "",
    note: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: props.items }),
      });
      const data = await res.json();
      if (res.status === 401) {
        props.onAuthRequired(); // session expired
        return;
      }
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      props.onDone(data.orderId, data.total_cents);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const input = "w-full rounded-lg border px-3 py-2 text-sm";
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-3">
      <form onSubmit={submit} className="max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-xl bg-white p-5">
        <h2 className="text-lg font-bold">Complete your order</h2>
        <input className={input} placeholder="Full name" required value={form.name} onChange={set("name")} />
        <input className={input} placeholder="Phone number" required inputMode="tel" value={form.phone} onChange={set("phone")} />
        <input className={input} placeholder="Email (optional)" type="email" value={form.email} onChange={set("email")} />
        <div className="flex gap-2 text-sm">
          {(["pickup", "delivery"] as const).map((f) => (
            <label key={f} className={`flex-1 cursor-pointer rounded-lg border p-2 text-center ${form.fulfilment === f ? "border-green-700 bg-green-50" : ""}`}>
              <input type="radio" className="sr-only" checked={form.fulfilment === f} onChange={() => setForm((s) => ({ ...s, fulfilment: f }))} />
              {f === "pickup" ? "Store pickup" : "Delivery"}
            </label>
          ))}
        </div>
        {form.fulfilment === "delivery" && (
          <input className={input} placeholder="Delivery address" required value={form.address} onChange={set("address")} />
        )}
        <textarea className={input} placeholder="Note (optional)" rows={2} value={form.note} onChange={set("note")} />
        <p className="text-xs text-neutral-500">Pay on pickup or on delivery.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className="flex-1 rounded-lg border py-2" onClick={props.onClose}>
            Cancel
          </button>
          <button disabled={busy} className="flex-1 rounded-lg bg-green-700 py-2 font-medium text-white disabled:opacity-50">
            {busy ? "Sending…" : `Place order · ${euros(props.total)}`}
          </button>
        </div>
      </form>
    </div>
  );
}

function AuthModal(props: {
  googleEnabled: boolean;
  onClose: () => void;
  onDone: (user: User) => void;
}) {
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = "w-full rounded-lg border px-3 py-2 text-sm";
  const register = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(register ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      props.onDone(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" onClick={props.onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-full w-full max-w-sm space-y-3 overflow-y-auto rounded-xl bg-white p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{register ? "Create your account" : "Sign in to order"}</h2>
          <button type="button" onClick={props.onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {props.googleEnabled && (
          <>
            <a
              href="/api/auth/google"
              className="block w-full rounded-lg border py-2 text-center text-sm font-medium hover:bg-neutral-50"
            >
              Continue with Google
            </a>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <span className="h-px flex-1 bg-neutral-200" />
              or use email
              <span className="h-px flex-1 bg-neutral-200" />
            </div>
          </>
        )}

        {register && (
          <input
            className={input}
            placeholder="Full name"
            autoComplete="name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        )}
        <input
          className={input}
          type="email"
          placeholder="Email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <input
          className={input}
          type="password"
          placeholder={register ? "Password (8+ characters)" : "Password"}
          autoComplete={register ? "new-password" : "current-password"}
          minLength={register ? 8 : undefined}
          maxLength={128}
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-green-700 py-2 font-medium text-white disabled:opacity-50">
          {busy ? "…" : register ? "Create account" : "Sign in"}
        </button>
        <p className="text-center text-sm text-neutral-600">
          {register ? "Already have an account?" : "New here?"}{" "}
          <button
            type="button"
            className="text-green-800 underline"
            onClick={() => {
              setMode(register ? "signin" : "register");
              setError("");
            }}
          >
            {register ? "Sign in" : "Create an account"}
          </button>
        </p>
      </form>
    </div>
  );
}
