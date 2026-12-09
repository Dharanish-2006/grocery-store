"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    hairlineCrate?: (stage: HTMLElement, onRead: (text: string) => void) => () => void;
  }
}

const SRC = "/hairline/crate.js";

function load(): Promise<void> {
  if (window.hairlineCrate) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const found = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    const el = found ?? Object.assign(document.createElement("script"), { src: SRC, async: true });
    el.addEventListener("load", () => resolve(), { once: true });
    el.addEventListener("error", () => reject(new Error("crate")), { once: true });
    if (!found) document.head.appendChild(el);
  });
}

// A line figure of a produce crate. Hovering a loaf, tomato or apple lifts it and
// its neighbours lean away. The caption works like a shelf label.
export function CrateFigure() {
  const ref = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");

  useEffect(() => {
    let destroy: (() => void) | undefined;
    let dead = false;
    load()
      .then(() => {
        if (dead || !ref.current || !window.hairlineCrate) return;
        destroy = window.hairlineCrate(ref.current, (t) => setLabel(t === "rest" ? "" : t));
      })
      .catch(() => {});
    return () => {
      dead = true;
      destroy?.();
    };
  }, []);

  return (
    <figure className="relative mx-auto w-full max-w-md md:max-w-none">
      <div ref={ref} className="crate-figure" />
      <figcaption
        aria-live="polite"
        className="mt-1 flex h-8 items-center justify-center gap-3 font-mono text-sm text-ink-soft"
      >
        <span className="h-px w-8 bg-line-strong" aria-hidden />
        <span className="min-w-[8ch] text-center">{label || "fresh today"}</span>
        <span className="h-px w-8 bg-line-strong" aria-hidden />
      </figcaption>
    </figure>
  );
}
