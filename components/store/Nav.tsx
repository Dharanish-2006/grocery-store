"use client";

import { BasketIcon, UserIcon } from "@phosphor-icons/react";
import type { User } from "@/lib/format";

export function Nav({
  count,
  user,
  onCart,
  onAccount,
}: {
  count: number;
  user: User | null;
  onCart: () => void;
  onAccount: () => void;
}) {
  const initials = user?.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="fixed inset-x-0 top-0 z-30 px-3 pt-3 sm:px-4 sm:pt-4">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 max-w-5xl items-center justify-between rounded-2xl bg-paper/80 pl-5 pr-2 shadow-card ring-1 ring-line backdrop-blur-xl"
      >
        <a href="/" className="font-serif text-xl tracking-tight">
          Neighbourhood Grocer
        </a>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onAccount}
            aria-label={user ? `Account: ${user.name}` : "Sign in"}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm font-medium text-ink-soft transition-[background-color,color,transform] duration-150 ease-expo hover:bg-sunk hover:text-ink active:scale-95"
          >
            {user ? (
              <span className="grid size-7 place-items-center rounded-full bg-accent-wash text-xs font-semibold text-accent-strong">
                {initials}
              </span>
            ) : (
              <UserIcon size={18} aria-hidden />
            )}
            <span className="hidden sm:inline">{user ? user.name.split(" ")[0] : "Sign in"}</span>
          </button>
          <button
            type="button"
            onClick={onCart}
            aria-label={`Open basket, ${count} ${count === 1 ? "item" : "items"}`}
            className="group inline-flex h-10 items-center gap-2.5 rounded-[10px] bg-ink pl-4 pr-1.5 text-sm font-medium text-paper transition-[transform,background-color] duration-150 ease-expo hover:bg-ink/88 active:scale-[0.97]"
          >
            <BasketIcon size={18} aria-hidden />
            <span className="hidden sm:inline">Basket</span>
            <span
              key={count}
              className={`grid h-7 min-w-7 place-items-center rounded-md px-1.5 text-xs font-semibold tabular-nums ${
                count > 0 ? "animate-pop bg-accent text-on-accent" : "bg-paper/15 text-paper"
              }`}
            >
              {count}
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
}
