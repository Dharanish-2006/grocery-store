"use client";

import { useMemo, type CSSProperties } from "react";
import { ArrowDownIcon, HandCoinsIcon, StorefrontIcon, TruckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui";
import { ProductArt } from "@/components/store/ProductArt";
import { useReveal } from "@/lib/use-reveal";
import { euros, type StoreProduct } from "@/lib/format";

const SLOTS = [
  "left-[4%] top-0 w-[58%] -rotate-3",
  "right-0 top-[26%] w-[56%] rotate-2",
  "bottom-0 left-[12%] w-[52%] -rotate-1",
];

export function Hero({
  products,
  loading,
  onPick,
}: {
  products: StoreProduct[];
  loading: boolean;
  onPick: (category: string) => void;
}) {
  const picks = useMemo(() => {
    const seen = new Set<string>();
    const out: StoreProduct[] = [];
    for (const p of products) {
      if (p.stock > 0 && !seen.has(p.category)) {
        seen.add(p.category);
        out.push(p);
      }
      if (out.length === 3) break;
    }
    return out;
  }, [products]);

  return (
    <section className="mx-auto grid max-w-5xl gap-12 px-4 pb-14 pt-32 sm:px-6 md:grid-cols-12 md:items-center md:gap-8 md:pb-24 md:pt-40">
      <div className="md:col-span-7">
        <Rise i={0}>
          <p className="text-sm font-medium text-accent-strong">Collect in store or get it delivered</p>
        </Rise>
        <Rise i={1}>
          <h1 className="mt-5 max-w-[14ch] font-serif text-[clamp(2.7rem,6vw,4.7rem)] leading-[1.02] tracking-[-0.025em]">
            Good food from the shop around the corner.
          </h1>
        </Rise>
        <Rise i={2}>
          <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-ink-soft">
            Fill a basket, choose how you want it, and pay at the till or at your door. Stock
            updates as people order, so what you see is what is on the shelf.
          </p>
        </Rise>
        <Rise i={3}>
          <div className="mt-9">
            <Button
              variant="accent"
              size="lg"
              icon={<ArrowDownIcon size={20} weight="bold" aria-hidden />}
              onClick={() => document.getElementById("aisles")?.scrollIntoView({ behavior: "smooth" })}
            >
              Start shopping
            </Button>
          </div>
        </Rise>
        <Rise i={4}>
          <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-line pt-6 text-sm text-ink-soft">
            <li className="flex items-center gap-2.5">
              <StorefrontIcon size={20} weight="duotone" aria-hidden /> Collect in store
            </li>
            <li className="flex items-center gap-2.5">
              <TruckIcon size={20} weight="duotone" aria-hidden /> Delivery to your door
            </li>
            <li className="flex items-center gap-2.5">
              <HandCoinsIcon size={20} weight="duotone" aria-hidden /> Pay on arrival
            </li>
          </ul>
        </Rise>
      </div>

      <div className="relative hidden h-[27rem] md:col-span-5 md:block" aria-label="Today's picks">
        {(loading ? [0, 1, 2] : picks.map((_, i) => i)).map((i) => (
          <div key={i} className={`absolute ${SLOTS[i]}`}>
            <Rise i={i + 2}>
              {loading ? <PickSkeleton /> : <Pick product={picks[i]} onPick={onPick} />}
            </Rise>
          </div>
        ))}
      </div>
    </section>
  );
}

function Rise({ children, i }: { children: React.ReactNode; i: number }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className="reveal" style={{ "--i": i } as CSSProperties}>
      {children}
    </div>
  );
}

function Pick({ product, onPick }: { product: StoreProduct; onPick: (c: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        onPick(product.category);
        document.getElementById("aisles")?.scrollIntoView({ behavior: "smooth" });
      }}
      className="group block w-full rounded-[1.75rem] bg-sunk p-1.5 text-left shadow-soft ring-1 ring-line transition-transform duration-700 ease-expo hover:-translate-y-1.5"
    >
      <div className="rounded-[calc(1.75rem-0.375rem)] bg-raised p-1.5 shadow-lift">
        <ProductArt
          name={product.name}
          category={product.category}
          imageUrl={product.image_url}
          className="aspect-[4/3] rounded-[1.25rem]"
        />
        <div className="flex items-baseline justify-between gap-3 px-2 pb-1.5 pt-3">
          <span className="truncate text-sm font-medium">{product.name}</span>
          <span className="text-sm tabular-nums text-ink-soft">{euros(product.price_cents)}</span>
        </div>
      </div>
    </button>
  );
}

function PickSkeleton() {
  return (
    <div className="rounded-[1.75rem] bg-sunk p-1.5 ring-1 ring-line">
      <div className="rounded-[calc(1.75rem-0.375rem)] bg-raised p-1.5">
        <div className="skeleton aspect-[4/3] rounded-[1.25rem]" />
        <div className="skeleton mx-2 mb-2 mt-3 h-4 w-2/3 rounded-full" />
      </div>
    </div>
  );
}
