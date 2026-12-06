"use client";

import { useEffect, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { CircleNotchIcon, MinusIcon, PlusIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";

export type Variant = "accent" | "dark" | "outline" | "ghost";

const VARIANTS: Record<Variant, string> = {
  accent: "bg-accent text-on-accent hover:bg-accent-strong",
  dark: "bg-ink text-paper hover:bg-ink/88",
  outline: "bg-transparent text-ink ring-1 ring-inset ring-line-strong hover:bg-sunk",
  ghost: "bg-transparent text-ink-soft hover:bg-sunk hover:text-ink",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  /** Trailing icon, rendered inside its own circular island. */
  icon?: ReactNode;
  loading?: boolean;
};

export function Button({
  variant = "dark",
  size = "md",
  icon,
  loading,
  className = "",
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  const box = {
    sm: icon ? "h-9 pl-4 pr-1 text-sm" : "h-9 px-4 text-sm",
    md: icon ? "h-11 pl-5 pr-1.5 text-sm" : "h-11 px-5 text-sm",
    lg: icon ? "h-14 pl-7 pr-2 text-base" : "h-14 px-7 text-base",
  }[size];
  const island = { sm: "size-7", md: "size-8", lg: "size-10" }[size];
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`group inline-flex shrink-0 items-center justify-center gap-3 rounded-full font-medium transition-[transform,background-color,box-shadow,opacity] duration-500 ease-expo active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${box} ${className}`}
      {...rest}
    >
      <span>{children}</span>
      {loading ? (
        <CircleNotchIcon className="animate-spin" size={18} aria-hidden />
      ) : icon ? (
        <span
          className={`grid place-items-center rounded-full bg-current/15 transition-transform duration-500 ease-expo group-hover:translate-x-0.5 group-hover:-translate-y-px ${island}`}
        >
          {icon}
        </span>
      ) : null}
    </button>
  );
}

export function IconButton({
  label,
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-10 shrink-0 place-items-center rounded-full text-ink-soft ring-1 ring-inset ring-line-strong transition-[transform,background-color,color] duration-500 ease-expo hover:bg-sunk hover:text-ink active:scale-90 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Stepper({
  qty,
  max,
  name,
  onChange,
  tone = "dark",
  size = "md",
}: {
  qty: number;
  max: number;
  name: string;
  onChange: (qty: number) => void;
  tone?: "dark" | "light";
  size?: "sm" | "md";
}) {
  const dark = tone === "dark";
  const btn = `grid place-items-center rounded-full transition-[transform,background-color,opacity] duration-300 ease-expo active:scale-85 disabled:pointer-events-none disabled:opacity-35 ${
    size === "md" ? "size-10" : "size-9"
  } ${dark ? "hover:bg-paper/15" : "hover:bg-sunk"}`;
  return (
    <div
      role="group"
      aria-label={`Quantity of ${name}`}
      className={`inline-flex items-center rounded-full p-0.5 ${
        dark ? "bg-ink text-paper" : "bg-raised text-ink ring-1 ring-inset ring-line-strong"
      }`}
    >
      <button type="button" aria-label={`Remove one ${name}`} className={btn} onClick={() => onChange(qty - 1)}>
        <MinusIcon size={14} weight="bold" />
      </button>
      <span className="min-w-7 text-center text-sm font-medium tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        aria-label={`Add one ${name}`}
        className={btn}
        disabled={qty >= max}
        onClick={() => onChange(qty + 1)}
      >
        <PlusIcon size={14} weight="bold" />
      </button>
    </div>
  );
}

export const INPUT =
  "h-12 w-full rounded-xl bg-raised px-4 text-[15px] ring-1 ring-inset ring-line-strong transition-shadow duration-300 placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent aria-[invalid=true]:ring-bad";

export function TextField({
  label,
  error,
  hint,
  className = "",
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
        className={`${INPUT} ${className}`}
        {...rest}
      />
      {hint && !error && (
        <p id={`${id}-h`} className="text-sm text-ink-faint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-e`} role="alert" className="text-sm text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextAreaField({
  label,
  className = "",
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        className={`${INPUT} h-auto min-h-24 resize-none py-3 ${className}`}
        {...rest}
      />
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: ReactNode }[];
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-sunk p-1"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,color,box-shadow] duration-500 ease-expo ${
              active ? "bg-raised text-ink shadow-soft ring-1 ring-line" : "text-ink-soft hover:text-ink"
            }`}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function InlineAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-bad-wash px-4 py-3 text-sm text-bad">
      <WarningCircleIcon size={18} weight="duotone" className="mt-px shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

// Double-bezel: an outer shell holding an inner core with a concentric radius.
export function Bezel({
  children,
  className = "",
  innerClassName = "",
  size = "lg",
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  size?: "md" | "lg";
}) {
  const outer = size === "lg" ? "rounded-[2rem] p-1.5" : "rounded-[1.5rem] p-1";
  const inner = size === "lg" ? "rounded-[calc(2rem-0.375rem)]" : "rounded-[calc(1.5rem-0.25rem)]";
  return (
    <div className={`bg-sunk ring-1 ring-line ${outer} ${className}`}>
      <div className={`bg-raised shadow-lift ${inner} ${innerClassName}`}>{children}</div>
    </div>
  );
}

export function Toast({
  message,
  tone = "neutral",
  onDismiss,
}: {
  message: string;
  tone?: "neutral" | "bad";
  onDismiss: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 8000);
    return () => clearTimeout(t);
  }, [message, onDismiss]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <div
        role="status"
        className={`pointer-events-auto flex max-w-md animate-drop-in items-center gap-3 rounded-full py-2 pl-5 pr-2 text-sm shadow-soft ${
          tone === "bad" ? "bg-bad text-on-accent" : "bg-ink text-paper"
        }`}
      >
        <span>{message}</span>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="grid size-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-paper/15"
        >
          <XIcon size={14} />
        </button>
      </div>
    </div>
  );
}
