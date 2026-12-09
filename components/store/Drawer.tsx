"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeftIcon, XIcon } from "@phosphor-icons/react";
import { IconButton } from "@/components/ui";

// One right-hand panel that hosts every step of the buying flow
// (basket, sign-in, checkout, confirmation) so nothing stacks on top of anything else.
export function Drawer({
  open,
  title,
  onClose,
  onBack,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onBack?: () => void;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  // Mount first, then flip to "shown" on the next frames so the slide-in animates.
  useEffect(() => {
    if (open) {
      setMounted(true);
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), 600);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (shown) panel.current?.focus();
  }, [shown]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-40">
      <div
        aria-hidden
        onClick={onClose}
        className={`absolute inset-0 bg-ink/35 transition-opacity duration-150 ease-expo ${
          shown ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`absolute inset-y-0 right-0 flex h-[100dvh] w-full flex-col bg-paper shadow-soft outline-none transition-transform duration-[400ms] ease-expo sm:w-[30rem] sm:rounded-l-[2rem] ${
          shown ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-6">
          <div className="flex items-center gap-3">
            {onBack && (
              <IconButton label="Back" onClick={onBack}>
                <ArrowLeftIcon size={18} />
              </IconButton>
            )}
            <h2 className="font-serif text-3xl tracking-tight">{title}</h2>
          </div>
          <IconButton label="Close" onClick={onClose}>
            <XIcon size={18} />
          </IconButton>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
