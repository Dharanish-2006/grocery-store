"use client";

import { PlusIcon, WarningIcon } from "@phosphor-icons/react";
import { euros, type Product } from "@/lib/format";

export type Stats = { orders_today: string; revenue_today: string; new_orders: string };

// A divided strip rather than four boxed cards: hairlines come from a 1px gap over a tinted base.
export function StatStrip({ stats, lowCount }: { stats: Stats; lowCount: number }) {
  const waiting = Number(stats.new_orders);
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line lg:grid-cols-4">
      <Stat label="Orders today" value={stats.orders_today} hint="Since midnight, not counting cancelled" />
      <Stat label="Revenue today" value={euros(Number(stats.revenue_today))} hint="Since midnight, not counting cancelled" />
      <Stat
        label="Waiting for you"
        value={stats.new_orders}
        hint={waiting > 0 ? "New orders to start" : "Nothing new"}
        tone={waiting > 0 ? "accent" : undefined}
      />
      <Stat
        label="Running low"
        value={String(lowCount)}
        hint={lowCount > 0 ? "At or below the alert level" : "Everything is stocked"}
        tone={lowCount > 0 ? "warn" : undefined}
      />
    </dl>
  );
}

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "accent" | "warn";
}) {
  const color = tone === "accent" ? "text-accent-strong" : tone === "warn" ? "text-warn" : "text-ink";
  return (
    <div className="bg-paper p-5 sm:p-6">
      <dt className="flex items-center gap-2 text-sm text-ink-soft">
        {tone && <span className={`size-1.5 rounded-full bg-current ${color}`} aria-hidden />}
        {label}
      </dt>
      <dd className={`mt-3 font-mono text-3xl font-medium tracking-tight tabular-nums sm:text-4xl ${color}`}>
        {value}
      </dd>
      <p className="mt-2 text-sm text-ink-faint">{hint}</p>
    </div>
  );
}

export function LowStockBar({
  items,
  onRestock,
}: {
  items: Product[];
  onRestock: (p: Product) => void;
}) {
  return (
    <section
      aria-label="Low stock"
      className="rounded-2xl bg-warn-wash p-5 ring-1 ring-warn/15 sm:p-6"
    >
      <h2 className="flex items-center gap-2.5 font-medium text-warn">
        <WarningIcon size={20} weight="duotone" aria-hidden />
        Running low
      </h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {items.map((p) => (
          <li
            key={p.id}
            className="flex items-center gap-3 rounded-xl bg-raised py-1.5 pl-4 pr-1.5 text-sm shadow-card ring-1 ring-line"
          >
            <span className="font-medium">{p.name}</span>
            <span className={`font-mono tabular-nums ${p.stock === 0 ? "text-bad" : "text-warn"}`}>
              {p.stock === 0 ? "sold out" : `${p.stock} left`}
            </span>
            <button
              type="button"
              onClick={() => onRestock(p)}
              aria-label={`Add 10 to ${p.name}`}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-ink px-3 text-xs font-medium text-paper transition-[transform,background-color] duration-150 ease-expo hover:bg-ink/85 active:scale-95"
            >
              <PlusIcon size={12} weight="bold" aria-hidden />
              10
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
