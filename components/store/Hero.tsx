"use client";

import type { CSSProperties } from "react";
import { ArrowDownIcon, HandCoinsIcon, StorefrontIcon, TruckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui";
import { CrateFigure } from "@/components/store/CrateFigure";
import { useReveal } from "@/lib/use-reveal";

export function Hero() {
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

      <div className="md:col-span-5 md:-mr-20 md:-ml-6">
        <Rise i={3}>
          <CrateFigure />
        </Rise>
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
