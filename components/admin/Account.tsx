"use client";

import { useState, type FormEvent } from "react";
import { Bezel, Button, InlineAlert, TextField } from "@/components/ui";

const MIN = 10;

export function Account({ onSaved }: { onSaved: (message: string) => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (next.length < MIN) return setError(`Use at least ${MIN} characters.`);
    if (next !== again) return setError("The two new passwords do not match.");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, next }),
      });
      if (res.ok) {
        setCurrent("");
        setNext("");
        setAgain("");
        onSaved("Password changed. Other devices were signed out.");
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
    <div className="grid max-w-md gap-4">
      <Bezel>
        <form onSubmit={submit} className="grid gap-5 p-6">
          <div>
            <h2 className="font-serif text-2xl tracking-tight">Change password</h2>
            <p className="mt-1.5 text-ink-soft">You stay signed in here. Every other device is signed out.</p>
          </div>
          <TextField
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN}
            hint={`At least ${MIN} characters.`}
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
          <TextField
            label="New password again"
            type="password"
            autoComplete="new-password"
            required
            value={again}
            onChange={(e) => setAgain(e.target.value)}
          />
          {error && <InlineAlert>{error}</InlineAlert>}
          <Button type="submit" variant="accent" size="lg" loading={busy} className="w-full sm:w-fit">
            Save password
          </Button>
        </form>
      </Bezel>
      <p className="text-sm text-ink-faint">
        Forgot it? Run <span className="font-mono">scripts/reset-admin-password.mjs</span> from the project, as described in the README.
      </p>
    </div>
  );
}
