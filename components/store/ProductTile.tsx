"use client";

import type { CSSProperties } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { Stepper } from "@/components/ui";
import { ProductArt } from "@/components/store/ProductArt";
import { useReveal } from "@/lib/use-reveal";
import { euros, type StoreProduct } from "@/lib/format";

const MAX_PER_ORDER = 20;

export function ProductTile({
  product: p,
  qty,
  index,
  onQty,
}: {
  product: StoreProduct;
  qty: number;
  index: number;
  onQty: (qty: number) => void;
}) {
  const ref = useReveal<HTMLElement>();
  const out = p.stock <= 0;
  const max = Math.min(p.stock, MAX_PER_ORDER);

  return (
    <article ref={ref} className="reveal group" style={{ "--i": index % 8 } as CSSProperties}>
      <div>
        <div className="relative">
          <ProductArt
            name={p.name}
            category={p.category}
            imageUrl={p.image_url}
            className={`aspect-[5/4] rounded-xl ${out ? "opacity-60 saturate-50" : ""}`}
          />
          {!out && p.stock <= 5 && (
            <span className="absolute left-3 top-3 rounded-md bg-raised/90 px-2.5 py-1 text-xs font-medium text-warn shadow-card">
              Only {p.stock} left
            </span>
          )}
          {out && (
            <span className="absolute left-3 top-3 rounded-md bg-raised/90 px-2.5 py-1 text-xs font-medium text-ink-soft shadow-card">
              Sold out
            </span>
          )}
          {!out && (
            <div className="absolute bottom-3 right-3">
              {qty === 0 ? (
                <button
                  type="button"
                  aria-label={`Add ${p.name} to basket`}
                  onClick={() => onQty(1)}
                  className="grid size-11 place-items-center rounded-[10px] bg-ink text-paper shadow-card transition-[transform,background-color] duration-150 ease-expo hover:bg-accent active:scale-90"
                >
                  <PlusIcon size={18} weight="bold" aria-hidden />
                </button>
              ) : (
                <Stepper qty={qty} max={max} name={p.name} onChange={onQty} />
              )}
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <h3 className="text-[15px] font-medium leading-snug">{p.name}</h3>
        <p className="shrink-0 font-mono text-[15px] tabular-nums">{euros(p.price_cents)}</p>
      </div>
      <p className="mt-0.5 text-sm text-ink-faint">per {p.unit}</p>
    </article>
  );
}

export function TileSkeleton() {
  return (
    <div aria-hidden>
      <div className="skeleton aspect-[5/4] rounded-xl" />
      <div className="skeleton mt-3 h-4 w-3/5 rounded-md" />
      <div className="skeleton mt-2 h-3.5 w-1/4 rounded-md" />
    </div>
  );
}
