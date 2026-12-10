"use client";

import { useState, type FormEvent } from "react";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { Bezel, Button, InlineAlert, TextField } from "@/components/ui";

export function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        onDone();
        return;
      }
      setError((await res.json().catch(() => ({}))).error || "Something went wrong. Please try again.");
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-[100dvh] md:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col justify-between bg-sunk p-12 md:flex">
        <a href="/" className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          Back to the shop
        </a>
        <div>
          <h1 className="font-serif text-[clamp(3.5rem,7vw,6rem)] leading-none tracking-[-0.03em]">Counter</h1>
          <p className="mt-6 max-w-[34ch] text-lg leading-relaxed text-ink-soft">
            Incoming orders, what needs doing next, and how much is left on the shelves.
          </p>
        </div>
        <p className="text-sm text-ink-faint">Staff only</p>
      </div>

      <div className="grid place-items-center px-4 py-16 sm:px-6">
        <div className="w-full max-w-sm">
          <h1 className="mb-8 font-serif text-5xl tracking-tight md:hidden">Counter</h1>
          <Bezel>
            <form onSubmit={submit} className="grid gap-5 p-7">
              <div>
                <h2 className="font-serif text-3xl tracking-tight">Staff sign in</h2>
                <p className="mt-1.5 text-ink-soft">Enter the shop password to continue.</p>
              </div>
              <TextField
                label="Password"
                type="password"
                autoComplete="current-password"
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {error && <InlineAlert>{error}</InlineAlert>}
              <Button
                type="submit"
                variant="accent"
                size="lg"
                loading={busy}
                icon={<ArrowRightIcon size={18} weight="bold" aria-hidden />}
                className="w-full"
              >
                Sign in
              </Button>
            </form>
          </Bezel>
          <details className="mt-5 text-sm text-ink-soft">
            <summary className="cursor-pointer underline-offset-4 hover:text-ink hover:underline">Forgot the password?</summary>
            <p className="mt-2 leading-relaxed">
              The shop owner can reset it from the project folder with{" "}
              <span className="font-mono">node --env-file=.env.local scripts/reset-admin-password.mjs</span>. After that,
              the ADMIN_PASSWORD from the environment works again.
            </p>
          </details>
          <a
            href="/"
            className="mt-6 block text-center text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline md:hidden"
          >
            Back to the shop
          </a>
        </div>
      </div>
    </main>
  );
}
