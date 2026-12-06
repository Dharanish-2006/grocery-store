"use client";

import { useEffect, useMemo, useState } from "react";
import { PhoneIcon, StorefrontIcon, TrayIcon, TruckIcon } from "@phosphor-icons/react";
import { Bezel, Button } from "@/components/ui";
import { euros, timeAgo, type Order } from "@/lib/format";

type Status = Order["status"];
type Filter = "active" | "completed" | "cancelled" | "all";

const PILL: Record<Status, string> = {
  new: "bg-accent-wash text-accent-strong",
  preparing: "bg-warn-wash text-warn",
  ready: "bg-ok-wash text-ok",
  completed: "bg-sunk text-ink-soft",
  cancelled: "bg-bad-wash text-bad",
};
const LABEL: Record<Status, string> = {
  new: "New",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

function nextStep(o: Order): { to: Status; label: string } | null {
  if (o.status === "new") return { to: "preparing", label: "Start preparing" };
  if (o.status === "preparing") return { to: "ready", label: "Mark ready" };
  if (o.status === "ready")
    return { to: "completed", label: o.fulfilment === "delivery" ? "Mark delivered" : "Mark collected" };
  return null;
}

const isActive = (o: Order) => o.status === "new" || o.status === "preparing" || o.status === "ready";

export function OrderQueue({
  orders,
  now,
  onStatus,
}: {
  orders: Order[];
  now: number;
  onStatus: (id: number, status: Status) => void;
}) {
  const [filter, setFilter] = useState<Filter>("active");

  const counts = useMemo(
    () => ({
      active: orders.filter(isActive).length,
      completed: orders.filter((o) => o.status === "completed").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
      all: orders.length,
    }),
    [orders],
  );
  const shown = orders.filter((o) =>
    filter === "all" ? true : filter === "active" ? isActive(o) : o.status === filter,
  );

  const chips: { id: Filter; label: string }[] = [
    { id: "active", label: "Open" },
    { id: "completed", label: "Completed" },
    { id: "cancelled", label: "Cancelled" },
    { id: "all", label: "All" },
  ];

  return (
    <div>
      <div role="group" aria-label="Filter orders" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {chips.map((c) => {
          const active = c.id === filter;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(c.id)}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium ring-1 ring-inset transition-[background-color,color,transform] duration-500 ease-expo active:scale-95 ${
                active
                  ? "bg-ink text-paper ring-ink"
                  : "text-ink-soft ring-line-strong hover:bg-sunk hover:text-ink"
              }`}
            >
              {c.label}
              <span className={`font-mono tabular-nums ${active ? "text-paper/60" : "text-ink-faint"}`}>
                {counts[c.id]}
              </span>
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <div className="mt-5 grid place-items-center rounded-[2rem] bg-sunk px-6 py-20 text-center ring-1 ring-line">
          <div>
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-raised text-ink-soft shadow-lift">
              <TrayIcon size={30} weight="duotone" aria-hidden />
            </div>
            <p className="mt-5 font-serif text-2xl">
              {filter === "active" ? "No open orders" : "Nothing here yet"}
            </p>
            <p className="mx-auto mt-2 max-w-[36ch] text-ink-soft">
              {filter === "active"
                ? "New orders appear here as customers place them. You will hear a chime."
                : "Orders show up in this list once they reach this status."}
            </p>
          </div>
        </div>
      ) : (
        <Bezel className="mt-5" innerClassName="overflow-hidden">
          <ul className="divide-y divide-line">
            {shown.map((o) => (
              <OrderRow key={o.id} order={o} now={now} onStatus={onStatus} />
            ))}
          </ul>
        </Bezel>
      )}
      {orders.length >= 60 && (
        <p className="mt-3 text-center text-sm text-ink-faint">Showing the latest 60 orders.</p>
      )}
    </div>
  );
}

function OrderRow({
  order: o,
  now,
  onStatus,
}: {
  order: Order;
  now: number;
  onStatus: (id: number, status: Status) => void;
}) {
  const step = nextStep(o);
  const open = isActive(o);
  return (
    <li className={`grid gap-5 p-5 sm:p-6 md:grid-cols-[1fr_auto] md:gap-8 ${o.status === "new" ? "bg-accent-wash/45" : ""}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-mono text-sm font-medium">#{o.id}</span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${PILL[o.status]}`}>{LABEL[o.status]}</span>
          <time
            dateTime={o.created_at}
            title={new Date(o.created_at).toLocaleString("en-GB")}
            className="text-sm text-ink-faint"
          >
            {timeAgo(o.created_at, now)}
          </time>
        </div>

        <p className="mt-3 text-lg font-medium leading-snug">{o.customer_name}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
          <a
            href={`tel:${o.phone}`}
            className="inline-flex items-center gap-1.5 font-mono underline-offset-4 hover:text-ink hover:underline"
          >
            <PhoneIcon size={15} aria-hidden />
            {o.phone}
          </a>
          <span className="inline-flex items-center gap-1.5">
            {o.fulfilment === "delivery" ? (
              <>
                <TruckIcon size={16} aria-hidden /> {o.address}
              </>
            ) : (
              <>
                <StorefrontIcon size={16} aria-hidden /> Collect in store
              </>
            )}
          </span>
        </div>

        <ul className="mt-4 grid gap-1 text-[15px]">
          {o.items.map((i, idx) => (
            <li key={idx} className="flex gap-3">
              <span className="w-8 shrink-0 font-mono tabular-nums text-ink-faint">{i.qty}×</span>
              <span>{i.name}</span>
            </li>
          ))}
        </ul>
        {o.note && (
          <p className="mt-4 rounded-xl bg-sunk px-4 py-3 text-sm italic text-ink-soft">“{o.note}”</p>
        )}
      </div>

      <div className="flex flex-row items-center justify-between gap-4 md:flex-col md:items-end md:justify-between">
        <p className="font-mono text-2xl font-medium tabular-nums">{euros(o.total_cents)}</p>
        {open && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {step && (
              <Button variant={o.status === "new" ? "accent" : "dark"} onClick={() => onStatus(o.id, step.to)}>
                {step.label}
              </Button>
            )}
            <ConfirmCancel onConfirm={() => onStatus(o.id, "cancelled")} />
          </div>
        )}
      </div>
    </li>
  );
}

// Two taps to cancel, so a stray tap never returns stock by accident.
function ConfirmCancel({ onConfirm }: { onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      onClick={() => (armed ? onConfirm() : setArmed(true))}
      className={`h-11 rounded-full px-5 text-sm font-medium transition-[background-color,color,transform] duration-500 ease-expo active:scale-95 ${
        armed ? "bg-bad text-on-accent" : "text-bad ring-1 ring-inset ring-bad/30 hover:bg-bad-wash"
      }`}
    >
      {armed ? "Tap again to cancel" : "Cancel"}
    </button>
  );
}
