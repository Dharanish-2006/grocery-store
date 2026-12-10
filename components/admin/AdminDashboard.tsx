"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRightIcon,
  BellIcon,
  BellSlashIcon,
  SignOutIcon,
} from "@phosphor-icons/react";
import { Button, IconButton, InlineAlert, Toast } from "@/components/ui";
import { Login } from "./Login";
import { LowStockBar, StatStrip, type Stats } from "./Stats";
import { OrderQueue } from "./OrderQueue";
import { Inventory } from "./Inventory";
import { Account } from "./Account";
import type { Order, Product } from "@/lib/format";
import { resizePhoto } from "@/lib/resize-image";

const POLL_MS = 8000;
type Data = { orders: Order[]; products: Product[]; stats: Stats };
type Tab = "orders" | "inventory" | "account";

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
    osc.onended = () => ctx.close();
  } catch {
    /* audio is optional */
  }
}

export default function AdminDashboard() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [offline, setOffline] = useState(false);
  const [failedFirst, setFailedFirst] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("orders");
  const [toast, setToast] = useState<{ message: string; tone: "neutral" | "bad" } | null>(null);
  const [sound, setSound] = useState(false);
  const [now, setNow] = useState(0);
  const maxId = useRef<number | null>(null);
  const soundRef = useRef(false);
  soundRef.current = sound;

  useEffect(() => {
    try {
      setSound(localStorage.getItem("counter-sound") === "1");
    } catch {}
    setNow(Date.now());
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const d = (await res.json()) as Data;
      const top = d.orders.reduce((m, o) => Math.max(m, o.id), 0);
      if (maxId.current !== null && top > maxId.current && soundRef.current) beep();
      maxId.current = top;
      setData(d);
      setAuthed(true);
      setOffline(false);
      setFailedFirst(false);
      setUpdatedAt(Date.now());
      setNow(Date.now());
    } catch {
      setOffline(true);
      setData((cur) => {
        if (!cur) setFailedFirst(true);
        return cur;
      });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!authed) return;
    const tick = () => {
      if (document.visibilityState === "visible") load();
    };
    const id = setInterval(tick, POLL_MS);
    const clock = setInterval(() => setNow(Date.now()), 30000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => {
      clearInterval(id);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
    };
  }, [authed, load]);

  const waiting = data ? Number(data.stats.new_orders) : 0;
  useEffect(() => {
    document.title = waiting > 0 ? `(${waiting}) Counter` : "Counter | Neighbourhood Grocer";
  }, [waiting]);

  const dismissToast = useCallback(() => setToast(null), []);

  async function act(url: string, method: string, body: unknown): Promise<boolean> {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        setAuthed(false);
        return false;
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setToast({ message: j.error || "That did not work. Please try again.", tone: "bad" });
        await load();
        return false;
      }
      await load();
      return true;
    } catch {
      setToast({ message: "Could not reach the server. Check your connection.", tone: "bad" });
      return false;
    }
  }

  // Sets or removes a product photo. A chosen file is shrunk in the browser first.
  async function photo(id: number, file: File | null): Promise<boolean> {
    try {
      let res: Response;
      if (file) {
        const blob = await resizePhoto(file);
        res = await fetch(`/api/admin/products/${id}/image`, {
          method: "POST",
          headers: { "Content-Type": blob.type },
          body: blob,
        });
      } else {
        res = await fetch(`/api/admin/products/${id}/image`, { method: "DELETE" });
      }
      if (res.status === 401) {
        setAuthed(false);
        return false;
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setToast({ message: j.error || "The photo could not be saved. Please try again.", tone: "bad" });
        return false;
      }
      await load();
      return true;
    } catch (e) {
      const message = e instanceof Error && e.message ? e.message : "Could not reach the server. Check your connection.";
      setToast({ message, tone: "bad" });
      return false;
    }
  }

  async function create(body: Record<string, unknown>, file: File | null): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        setAuthed(false);
        return false;
      }
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast({ message: j.error || "That did not work. Please try again.", tone: "bad" });
        return false;
      }
      if (file && typeof j.id === "number") await photo(j.id, file);
      await load();
      return true;
    } catch {
      setToast({ message: "Could not reach the server. Check your connection.", tone: "bad" });
      return false;
    }
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => {});
    setData(null);
    maxId.current = null;
    setAuthed(false);
  }

  function toggleSound() {
    const next = !sound;
    setSound(next);
    try {
      localStorage.setItem("counter-sound", next ? "1" : "0");
    } catch {}
    if (next) beep();
  }

  if (authed === false) {
    return (
      <Login
        onDone={() => {
          setAuthed(null);
          load();
        }}
      />
    );
  }

  const low = data ? data.products.filter((p) => p.active && p.stock <= p.low_stock_threshold) : [];
  const seconds = updatedAt ? Math.max(0, Math.round((now - updatedAt) / 1000)) : null;

  return (
    <div className="min-h-[100dvh] bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <h1 className="font-serif text-2xl tracking-tight">Counter</h1>
          <span
            className={`flex items-center gap-2 rounded-md px-3 py-1 text-xs ${
              offline ? "bg-bad-wash text-bad" : "bg-ok-wash text-ok"
            }`}
            role="status"
          >
            <span className={`size-1.5 rounded-full bg-current ${offline ? "" : "animate-pulse-dot"}`} aria-hidden />
            {offline ? "Offline" : "Live"}
            {!offline && seconds !== null && <span className="hidden font-mono tabular-nums sm:inline">{seconds < 5 ? "now" : `${seconds}s ago`}</span>}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <IconButton label={sound ? "Mute new order chime" : "Play a chime for new orders"} onClick={toggleSound}>
              {sound ? <BellIcon size={18} weight="duotone" /> : <BellSlashIcon size={18} />}
            </IconButton>
            <a
              href="/"
              className="hidden h-10 items-center gap-1.5 rounded-[10px] px-4 text-sm text-ink-soft ring-1 ring-inset ring-line-strong transition-colors duration-150 hover:bg-sunk hover:text-ink sm:inline-flex"
            >
              View shop
              <ArrowUpRightIcon size={14} aria-hidden />
            </a>
            <IconButton label="Log out" onClick={logout}>
              <SignOutIcon size={18} />
            </IconButton>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6 sm:py-10">
        {offline && data && (
          <InlineAlert>Connection lost. Showing the last numbers we had; retrying automatically.</InlineAlert>
        )}

        {!data ? (
          failedFirst ? (
            <div className="grid place-items-center py-24 text-center">
              <div>
                <p className="font-serif text-2xl">Could not load the dashboard</p>
                <p className="mt-2 text-ink-soft">Check your connection and try again.</p>
                <Button className="mt-6" variant="dark" onClick={() => { setFailedFirst(false); load(); }}>
                  Retry
                </Button>
              </div>
            </div>
          ) : (
            <div aria-busy="true" className="grid gap-6">
              <div className="skeleton h-36 rounded-2xl" />
              <div className="skeleton h-12 w-64 rounded-md" />
              <div className="skeleton h-80 rounded-2xl" />
            </div>
          )
        ) : (
          <>
            <StatStrip stats={data.stats} lowCount={low.length} />

            {low.length > 0 && (
              <LowStockBar
                items={low}
                onRestock={(p) => act(`/api/admin/products/${p.id}`, "PATCH", { stock_delta: 10 })}
              />
            )}

            <div role="tablist" aria-label="Dashboard section" className="inline-flex w-fit rounded-xl bg-sunk p-1 ring-1 ring-line">
              {([
                ["orders", "Orders"],
                ["inventory", "Inventory"],
                ["account", "Account"],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`h-10 rounded-lg px-5 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ease-expo ${
                    tab === id ? "bg-raised text-ink shadow-card" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {label}
                  {id === "orders" && waiting > 0 && (
                    <span className="ml-2 rounded-md bg-accent px-1.5 py-0.5 font-mono text-xs text-on-accent">{waiting}</span>
                  )}
                </button>
              ))}
            </div>

            {tab === "orders" ? (
              <OrderQueue
                orders={data.orders}
                now={now}
                onStatus={(id, status) => void act(`/api/admin/orders/${id}`, "PATCH", { status })}
              />
            ) : tab === "account" ? (
              <Account onSaved={(message) => setToast({ message, tone: "neutral" })} />
            ) : (
              <Inventory
                products={data.products}
                onPatch={(id, body) => act(`/api/admin/products/${id}`, "PATCH", body)}
                onCreate={create}
                onPhoto={photo}
              />
            )}
          </>
        )}
      </main>

      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />}
    </div>
  );
}
