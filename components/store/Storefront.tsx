"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowsClockwiseIcon, MagnifyingGlassIcon, WifiSlashIcon } from "@phosphor-icons/react";
import { Button, Toast } from "@/components/ui";
import { Nav } from "@/components/store/Nav";
import { Hero } from "@/components/store/Hero";
import { ProductTile, TileSkeleton } from "@/components/store/ProductTile";
import { Drawer } from "@/components/store/Drawer";
import {
  AccountView,
  AuthView,
  CartView,
  CheckoutView,
  DoneView,
  type Line,
} from "@/components/store/views";
import type { StoreProduct, User } from "@/lib/format";

type Cart = Record<number, number>;
type View = "cart" | "auth" | "checkout" | "done" | "account";

const AUTH_ERRORS: Record<string, string> = {
  google_failed: "Google sign-in did not complete. Please try again.",
  google_unverified: "Your Google email address is not verified, so we cannot use it.",
  google_not_configured: "Google sign-in is not set up for this shop yet.",
};

const TITLES: Record<View, string> = {
  cart: "Your basket",
  auth: "Sign in",
  checkout: "Checkout",
  done: "Order placed",
  account: "Your account",
};

export default function Storefront() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Cart>({});
  const [user, setUser] = useState<User | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("cart");
  const [done, setDone] = useState<{ id: number; total: number } | null>(null);
  const [toast, setToast] = useState("");

  const loadProducts = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch("/api/products");
      if (!res.ok) throw new Error();
      const d = await res.json();
      setProducts(d.products);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cart");
      if (saved) setCart(JSON.parse(saved));
    } catch {}

    // Returning from Google: reopen the basket, or explain why sign-in failed.
    const params = new URLSearchParams(window.location.search);
    const authError = params.get("auth_error");
    if (params.has("signed_in") || authError) {
      if (authError) setToast(AUTH_ERRORS[authError] ?? "Sign-in failed. Please try again.");
      if (params.has("signed_in")) {
        setView("cart");
        setOpen(true);
      }
      window.history.replaceState(null, "", "/");
    }

    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user);
        setGoogleEnabled(!!d.googleEnabled);
      })
      .catch(() => {});
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) m.set(p.category, (m.get(p.category) ?? 0) + 1);
    return m;
  }, [products]);
  const categories = useMemo(() => ["All", ...counts.keys()], [counts]);

  const q = query.trim().toLowerCase();
  const visible = products.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
  );

  const lines: Line[] = Object.entries(cart)
    .map(([id, qty]) => ({ product: byId.get(Number(id)), qty }))
    .filter((l): l is Line => !!l.product && l.qty > 0 && l.product.stock > 0)
    .map((l) => ({ ...l, qty: Math.min(l.qty, l.product.stock, 20) }));
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.qty * l.product.price_cents, 0);

  const setQty = useCallback((p: StoreProduct, qty: number) => {
    const clamped = Math.max(0, Math.min(qty, p.stock, 20));
    setCart((c) => {
      const next = { ...c };
      if (clamped === 0) delete next[p.id];
      else next[p.id] = clamped;
      return next;
    });
  }, []);

  const openDrawer = (v: View) => {
    setView(v);
    setOpen(true);
  };
  const closeDrawer = useCallback(() => {
    setOpen(false);
    if (view === "done") loadProducts(); // stock changed
  }, [view, loadProducts]);

  const goShop = () => {
    setOpen(false);
    document.getElementById("aisles")?.scrollIntoView({ behavior: "smooth" });
  };

  const back = view === "checkout" ? () => setView("cart") : view === "auth" ? () => setView("cart") : undefined;

  return (
    <div className="overflow-x-clip">
      <Nav
        count={count}
        user={user}
        onCart={() => openDrawer("cart")}
        onAccount={() => openDrawer(user ? "account" : "auth")}
      />

      <main>
        <Hero
          products={products}
          loading={loading}
          onPick={(c) => {
            setCategory(c);
            setQuery("");
          }}
        />

        <section id="aisles" className="mx-auto max-w-5xl px-4 pb-28 sm:px-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-serif text-4xl tracking-tight md:text-5xl">The shelves</h2>
              <p className="mt-2 text-ink-soft" aria-live="polite">
                {loading
                  ? "Checking what is in stock"
                  : `${visible.length} ${visible.length === 1 ? "item" : "items"}${
                      category !== "All" ? ` in ${category}` : ""
                    }`}
              </p>
            </div>
            <label className="relative block md:w-80">
              <span className="sr-only">Search the shelves</span>
              <MagnifyingGlassIcon
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the shelves"
                className="h-12 w-full rounded-full bg-raised pl-11 pr-4 text-[15px] ring-1 ring-inset ring-line-strong transition-shadow duration-300 placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
          </div>

          <div
            role="group"
            aria-label="Categories"
            className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
          >
            {categories.map((c) => {
              const active = c === category;
              const n = c === "All" ? products.length : (counts.get(c) ?? 0);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(c)}
                  className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-medium ring-1 ring-inset transition-[background-color,color,transform] duration-500 ease-expo active:scale-95 ${
                    active
                      ? "bg-ink text-paper ring-ink"
                      : "bg-transparent text-ink-soft ring-line-strong hover:bg-sunk hover:text-ink"
                  }`}
                >
                  {c}
                  <span className={`tabular-nums ${active ? "text-paper/60" : "text-ink-faint"}`}>{n}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-8">
            {loading ? (
              <Grid>
                {Array.from({ length: 8 }, (_, i) => (
                  <TileSkeleton key={i} />
                ))}
              </Grid>
            ) : loadError ? (
              <Empty
                icon={<WifiSlashIcon size={32} weight="duotone" aria-hidden />}
                title="The shelves did not load"
                text="Check your connection and try again."
                action={
                  <Button
                    variant="dark"
                    icon={<ArrowsClockwiseIcon size={16} aria-hidden />}
                    onClick={() => {
                      setLoading(true);
                      loadProducts();
                    }}
                  >
                    Try again
                  </Button>
                }
              />
            ) : visible.length === 0 ? (
              <Empty
                icon={<MagnifyingGlassIcon size={32} weight="duotone" aria-hidden />}
                title={q ? `Nothing matches "${query.trim()}"` : "Nothing on this shelf yet"}
                text="Try another word or look in a different aisle."
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setCategory("All");
                    }}
                  >
                    Show everything
                  </Button>
                }
              />
            ) : (
              <Grid>
                {visible.map((p, i) => (
                  <ProductTile
                    key={p.id}
                    product={p}
                    index={i}
                    qty={cart[p.id] ?? 0}
                    onQty={(n) => setQty(p, n)}
                  />
                ))}
              </Grid>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-serif text-2xl tracking-tight">Neighbourhood Grocer</p>
            <p className="mt-2 max-w-[44ch] text-sm text-ink-soft">
              Prices include VAT. Pay when you collect or when your order arrives.
            </p>
          </div>
          <a
            href="/admin"
            className="text-sm text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            Staff sign in
          </a>
        </div>
      </footer>

      <Drawer
        open={open}
        title={TITLES[view]}
        onClose={closeDrawer}
        onBack={open ? back : undefined}
      >
        {view === "cart" && (
          <CartView
            lines={lines}
            total={total}
            user={user}
            onQty={setQty}
            onBrowse={goShop}
            onCheckout={() => setView(user ? "checkout" : "auth")}
          />
        )}
        {view === "auth" && (
          <AuthView
            googleEnabled={googleEnabled}
            onDone={(u) => {
              setUser(u);
              if (count > 0) setView("checkout");
              else setOpen(false);
            }}
          />
        )}
        {view === "checkout" && user && (
          <CheckoutView
            user={user}
            lines={lines}
            total={total}
            onAuthRequired={() => {
              setUser(null);
              setView("auth");
            }}
            onDone={(id, t) => {
              setCart({});
              setDone({ id, total: t });
              setView("done");
            }}
          />
        )}
        {view === "done" && done && <DoneView order={done} onClose={closeDrawer} />}
        {view === "account" && user && (
          <AccountView
            user={user}
            onClose={closeDrawer}
            onLogout={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              setUser(null);
              setOpen(false);
            }}
          />
        )}
      </Drawer>

      {toast && <Toast message={toast} tone="bad" onDismiss={() => setToast("")} />}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
      {children}
    </div>
  );
}

function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  action: React.ReactNode;
}) {
  return (
    <div className="grid place-items-center rounded-[2rem] bg-sunk px-6 py-20 text-center ring-1 ring-line">
      <div>
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-raised text-ink-soft shadow-lift">
          {icon}
        </div>
        <p className="mt-5 font-serif text-2xl">{title}</p>
        <p className="mx-auto mt-2 max-w-[34ch] text-ink-soft">{text}</p>
        <div className="mt-6">{action}</div>
      </div>
    </div>
  );
}
