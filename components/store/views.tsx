"use client";

import { useId, useState, type FormEvent } from "react";
import {
  ArrowRightIcon,
  BasketIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeSlashIcon,
  GoogleLogoIcon,
  SignOutIcon,
  StorefrontIcon,
  TruckIcon,
} from "@phosphor-icons/react";
import {
  Button,
  INPUT,
  InlineAlert,
  Segmented,
  Stepper,
  TextAreaField,
  TextField,
} from "@/components/ui";
import { ProductArt } from "@/components/store/ProductArt";
import { euros, type StoreProduct, type User } from "@/lib/format";

export type Line = { product: StoreProduct; qty: number };

const BODY = "min-h-0 flex-1 overflow-y-auto px-6";
const FOOT = "border-t border-line px-6 py-5";

/* ------------------------------ Basket ------------------------------ */

export function CartView({
  lines,
  total,
  user,
  onQty,
  onBrowse,
  onCheckout,
}: {
  lines: Line[];
  total: number;
  user: User | null;
  onQty: (p: StoreProduct, qty: number) => void;
  onBrowse: () => void;
  onCheckout: () => void;
}) {
  if (lines.length === 0) {
    return (
      <div className="grid flex-1 place-items-center px-8 pb-16 text-center">
        <div>
          <div className="mx-auto grid size-20 place-items-center rounded-full bg-sunk text-ink-soft">
            <BasketIcon size={36} weight="duotone" aria-hidden />
          </div>
          <p className="mt-6 font-serif text-2xl">Your basket is empty</p>
          <p className="mx-auto mt-2 max-w-[30ch] text-ink-soft">
            Add a few things from the shelves and they will show up here.
          </p>
          <Button className="mt-8" variant="dark" onClick={onBrowse}>
            Browse the shelves
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <ul className={BODY}>
        {lines.map(({ product: p, qty }) => (
          <li key={p.id} className="grid grid-cols-[3.5rem_1fr_auto] gap-4 border-b border-line py-5 first:pt-2">
            <ProductArt
              name={p.name}
              category={p.category}
              imageUrl={p.image_url}
              className="size-14 rounded-2xl"
            />
            <div className="min-w-0">
              <p className="truncate font-medium">{p.name}</p>
              <p className="text-sm text-ink-faint">
                {euros(p.price_cents)} per {p.unit}
              </p>
              <div className="mt-3">
                <Stepper
                  qty={qty}
                  max={Math.min(p.stock, 20)}
                  name={p.name}
                  tone="light"
                  size="sm"
                  onChange={(q) => onQty(p, q)}
                />
              </div>
            </div>
            <p className="font-medium tabular-nums">{euros(p.price_cents * qty)}</p>
          </li>
        ))}
      </ul>
      <div className={FOOT}>
        <div className="flex items-baseline justify-between">
          <span className="text-ink-soft">Total, VAT included</span>
          <span className="font-serif text-3xl tabular-nums">{euros(total)}</span>
        </div>
        <Button
          className="mt-5 w-full"
          variant="accent"
          size="lg"
          icon={<ArrowRightIcon size={18} weight="bold" aria-hidden />}
          onClick={onCheckout}
        >
          {user ? "Checkout" : "Sign in to check out"}
        </Button>
        <p className="mt-3 text-center text-sm text-ink-faint">Pay when you collect or when it arrives.</p>
      </div>
    </>
  );
}

/* ------------------------------ Sign in ------------------------------ */

export function AuthView({
  googleEnabled,
  onDone,
}: {
  googleEnabled: boolean;
  onDone: (user: User) => void;
}) {
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pwId = useId();
  const register = mode === "register";

  async function submit(e: FormEvent) {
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
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      onDone(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className={`${BODY} grid content-start gap-5 pb-6`}>
        <p className="text-ink-soft">
          {register
            ? "Create an account to place orders and keep your details for next time."
            : "Sign in to place your order."}
        </p>
        <Segmented
          label="Account"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setError("");
          }}
          options={[
            { value: "signin", label: "Sign in" },
            { value: "register", label: "Create account" },
          ]}
        />

        {googleEnabled && (
          <>
            <a
              href="/api/auth/google"
              className="flex h-12 items-center justify-center gap-3 rounded-[10px] text-[15px] font-medium ring-1 ring-inset ring-line-strong transition-[background-color,transform] duration-150 ease-expo hover:bg-sunk active:scale-[0.98]"
            >
              <GoogleLogoIcon size={20} weight="bold" aria-hidden />
              Continue with Google
            </a>
            <div className="flex items-center gap-3 text-sm text-ink-faint">
              <span className="h-px flex-1 bg-line" />
              or use your email
              <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}

        {register && (
          <TextField
            label="Full name"
            autoComplete="name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        )}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <div className="grid gap-2">
          <label htmlFor={pwId} className="text-sm font-medium">
            Password
          </label>
          <div className="relative">
            <input
              id={pwId}
              className={`${INPUT} pr-12`}
              type={show ? "text" : "password"}
              autoComplete={register ? "new-password" : "current-password"}
              minLength={register ? 8 : undefined}
              maxLength={128}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow(!show)}
              className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-full text-ink-faint transition-colors hover:bg-sunk hover:text-ink"
            >
              {show ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
            </button>
          </div>
          {register && <p className="text-sm text-ink-faint">At least 8 characters.</p>}
        </div>
        {error && <InlineAlert>{error}</InlineAlert>}
      </div>
      <div className={FOOT}>
        <Button
          type="submit"
          className="w-full"
          variant="accent"
          size="lg"
          loading={busy}
          icon={<ArrowRightIcon size={18} weight="bold" aria-hidden />}
        >
          {register ? "Create account" : "Sign in"}
        </Button>
      </div>
    </form>
  );
}

/* ------------------------------ Checkout ------------------------------ */

export function CheckoutView({
  user,
  lines,
  total,
  onAuthRequired,
  onDone,
}: {
  user: User;
  lines: Line[];
  total: number;
  onAuthRequired: () => void;
  onDone: (orderId: number, total: number) => void;
}) {
  const [form, setForm] = useState({
    name: user.name,
    phone: "",
    email: user.email,
    fulfilment: "pickup" as "pickup" | "delivery",
    address: "",
    note: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const delivery = form.fulfilment === "delivery";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: lines.map((l) => ({ id: l.product.id, qty: l.qty })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        onAuthRequired(); // session expired
        return;
      }
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      onDone(data.orderId, data.total_cents);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className={`${BODY} grid content-start gap-5 pb-6`}>
        <p className="rounded-2xl bg-sunk px-4 py-3 text-sm text-ink-soft">
          {count} {count === 1 ? "item" : "items"} in your basket, {euros(total)} in total.
        </p>
        <Segmented
          label="How do you want it?"
          value={form.fulfilment}
          onChange={(fulfilment) => setForm({ ...form, fulfilment })}
          options={[
            { value: "pickup", label: "Collect", icon: <StorefrontIcon size={18} aria-hidden /> },
            { value: "delivery", label: "Delivery", icon: <TruckIcon size={18} aria-hidden /> },
          ]}
        />
        <TextField
          label="Full name"
          autoComplete="name"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <TextField
          label="Phone number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          hint="We call this number if something is out of stock."
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        {delivery && (
          <TextField
            label="Delivery address"
            autoComplete="street-address"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        )}
        <TextAreaField
          label="Note for the shop (optional)"
          rows={2}
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
        />
        {error && <InlineAlert>{error}</InlineAlert>}
      </div>
      <div className={FOOT}>
        <Button
          type="submit"
          className="w-full"
          variant="accent"
          size="lg"
          loading={busy}
          icon={<ArrowRightIcon size={18} weight="bold" aria-hidden />}
        >
          Place order, {euros(total)}
        </Button>
        <p className="mt-3 text-center text-sm text-ink-faint">
          {delivery ? "Pay when it arrives." : "Pay when you collect."}
        </p>
      </div>
    </form>
  );
}

/* ------------------------------ Confirmation ------------------------------ */

export function DoneView({
  order,
  onClose,
}: {
  order: { id: number; total: number };
  onClose: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="grid flex-1 place-items-center px-8 pb-10 text-center">
        <div>
          <div className="mx-auto grid size-20 place-items-center rounded-full bg-accent-wash text-accent-strong">
            <CheckCircleIcon size={40} weight="duotone" aria-hidden />
          </div>
          <p className="mt-6 font-serif text-3xl">We have your order</p>
          <p className="mt-3 text-ink-soft">
            Order <span className="font-mono text-ink">#{order.id}</span>, {euros(order.total)}
          </p>
          <p className="mx-auto mt-5 max-w-[34ch] text-ink-soft">
            The shop will call to confirm. You pay when you collect or when it arrives.
          </p>
        </div>
      </div>
      <div className={FOOT}>
        <Button className="w-full" variant="dark" size="lg" onClick={onClose}>
          Keep shopping
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------ Account ------------------------------ */

export function AccountView({
  user,
  onLogout,
  onClose,
}: {
  user: User;
  onLogout: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <div className={`${BODY} pb-6`}>
        <dl className="grid gap-5 rounded-2xl bg-sunk p-5">
          <div>
            <dt className="text-sm text-ink-faint">Name</dt>
            <dd className="mt-0.5 font-medium">{user.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-faint">Email</dt>
            <dd className="mt-0.5 break-all font-medium">{user.email}</dd>
          </div>
        </dl>
      </div>
      <div className={`${FOOT} grid gap-3`}>
        <Button
          className="w-full"
          variant="outline"
          size="lg"
          icon={<SignOutIcon size={18} aria-hidden />}
          onClick={onLogout}
        >
          Log out
        </Button>
        <Button className="w-full" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
