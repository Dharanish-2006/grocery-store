"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { CameraIcon, MagnifyingGlassIcon, MinusIcon, PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { Bezel, Button, TextField } from "@/components/ui";
import { ProductArt } from "@/components/store/ProductArt";
import { euros, type Product } from "@/lib/format";

type Patch = Record<string, unknown>;

const GRID = "md:grid-cols-[minmax(0,2.2fr)_7rem_12.5rem_6.5rem_5rem]";

export function Inventory({
  products,
  onPatch,
  onCreate,
  onPhoto,
}: {
  products: Product[];
  onPatch: (id: number, body: Patch) => Promise<boolean>;
  onCreate: (body: Patch, photo: File | null) => Promise<boolean>;
  onPhoto: (id: number, file: File | null) => Promise<boolean>;
}) {
  const [query, setQuery] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [adding, setAdding] = useState(false);

  const q = query.trim().toLowerCase();
  const rows = products.filter(
    (p) =>
      (!lowOnly || (p.active && p.stock <= p.low_stock_threshold)) &&
      (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
  );
  const categories = useMemo(() => [...new Set(products.map((p) => p.category))], [products]);

  return (
    <div className="grid gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block flex-1 sm:max-w-sm">
          <span className="sr-only">Search products</span>
          <MagnifyingGlassIcon
            size={18}
            aria-hidden
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products"
            className="h-11 w-full rounded-[10px] bg-raised pl-11 pr-4 text-[15px] ring-1 ring-inset ring-line-strong transition-shadow duration-150 placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </label>
        <button
          type="button"
          aria-pressed={lowOnly}
          onClick={() => setLowOnly(!lowOnly)}
          className={`h-11 rounded-[10px] px-5 text-sm font-medium ring-1 ring-inset transition-[background-color,color,transform] duration-150 ease-expo active:scale-95 ${
            lowOnly ? "bg-ink text-paper ring-ink" : "text-ink-soft ring-line-strong hover:bg-sunk hover:text-ink"
          }`}
        >
          Running low only
        </button>
        <Button
          variant={adding ? "outline" : "dark"}
          className="sm:ml-auto"
          icon={<PlusIcon size={16} weight="bold" aria-hidden className={`transition-transform duration-150 ease-expo ${adding ? "rotate-45" : ""}`} />}
          onClick={() => setAdding(!adding)}
        >
          {adding ? "Close" : "New product"}
        </Button>
      </div>

      {adding && (
        <AddProduct
          categories={categories}
          onCreate={async (body, file) => {
            const ok = await onCreate(body, file);
            if (ok) setAdding(false);
            return ok;
          }}
        />
      )}

      <Bezel innerClassName="overflow-hidden">
        <div className={`hidden grid-cols-1 gap-4 border-b border-line px-6 py-3 text-sm text-ink-faint md:grid ${GRID}`}>
          <span>Product</span>
          <span>Price</span>
          <span>In stock</span>
          <span>Alert at</span>
          <span>For sale</span>
        </div>
        {rows.length === 0 ? (
          <p className="px-6 py-14 text-center text-ink-soft">
            {products.length === 0 ? "No products yet. Add your first one above." : "No products match."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((p) => (
              <Row key={p.id} p={p} onPatch={onPatch} onPhoto={onPhoto} />
            ))}
          </ul>
        )}
      </Bezel>
    </div>
  );
}

function Row({
  p,
  onPatch,
  onPhoto,
}: {
  p: Product;
  onPatch: (id: number, body: Patch) => Promise<boolean>;
  onPhoto: (id: number, file: File | null) => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    await onPhoto(p.id, file);
    setBusy(false);
    if (input.current) input.current.value = "";
  }
  async function remove() {
    setBusy(true);
    await onPhoto(p.id, null);
    setBusy(false);
  }
  const low = p.stock <= p.low_stock_threshold;
  const stockColor = p.stock === 0 ? "text-bad" : low ? "text-warn" : "text-ink";
  const step = (stock_delta: number) => onPatch(p.id, { stock_delta });
  const btn =
    "grid size-9 place-items-center rounded-full ring-1 ring-inset ring-line-strong transition-[transform,background-color] duration-150 ease-expo hover:bg-sunk active:scale-90 disabled:pointer-events-none disabled:opacity-35";

  return (
    <li className={`grid gap-x-4 gap-y-4 px-5 py-4 sm:px-6 md:items-center ${GRID} ${p.active ? "" : "opacity-55"}`}>
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label={p.image_url ? `Change photo of ${p.name}` : `Add a photo of ${p.name}`}
          className="group relative size-12 shrink-0 overflow-hidden rounded-xl ring-1 ring-line transition-opacity duration-150 disabled:opacity-50"
        >
          <ProductArt name={p.name} category={p.category} imageUrl={p.image_url} className="size-full" />
          <span className="absolute inset-0 grid place-items-center bg-ink/55 text-paper opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
            <CameraIcon size={18} aria-hidden />
          </span>
        </button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <div className="min-w-0">
          <p className="truncate font-medium">{p.name}</p>
          <p className="truncate text-sm text-ink-faint">
            {p.category} · per {p.unit}
          </p>
          <p className="mt-0.5 text-sm text-ink-faint">
            {busy ? (
              "Saving photo"
            ) : (
              <>
                <button type="button" onClick={() => input.current?.click()} className="underline-offset-4 hover:text-ink hover:underline">
                  {p.image_url ? "Change photo" : "Add photo"}
                </button>
                {p.image_url && (
                  <>
                    <span aria-hidden> · </span>
                    <button type="button" onClick={remove} className="underline-offset-4 hover:text-bad hover:underline">
                      Remove
                    </button>
                  </>
                )}
              </>
            )}
          </p>
        </div>
      </div>

      <Cell label="Price">
        <InlineNumber
          label={`Price of ${p.name}`}
          value={p.price_cents / 100}
          step={0.01}
          format={(v) => euros(Math.round(v * 100))}
          onSave={(v) => onPatch(p.id, { price_euros: v })}
        />
      </Cell>

      <Cell label="In stock">
        <div className="flex items-center gap-1.5">
          <button type="button" className={btn} aria-label={`Remove one ${p.name}`} disabled={p.stock === 0} onClick={() => step(-1)}>
            <MinusIcon size={14} weight="bold" />
          </button>
          <span className={`w-12 text-center font-mono text-lg font-medium tabular-nums ${stockColor}`} aria-live="polite">
            {p.stock}
          </span>
          <button type="button" className={btn} aria-label={`Add one ${p.name}`} onClick={() => step(1)}>
            <PlusIcon size={14} weight="bold" />
          </button>
          <button
            type="button"
            className="ml-1 h-9 rounded-[10px] px-3 font-mono text-xs ring-1 ring-inset ring-line-strong transition-[transform,background-color] duration-150 ease-expo hover:bg-sunk active:scale-90"
            aria-label={`Add ten ${p.name}`}
            onClick={() => step(10)}
          >
            +10
          </button>
        </div>
      </Cell>

      <Cell label="Alert at">
        <InlineNumber
          label={`Low stock alert for ${p.name}`}
          value={p.low_stock_threshold}
          step={1}
          format={(v) => String(v)}
          onSave={(v) => onPatch(p.id, { low_stock_threshold: v })}
        />
      </Cell>

      <Cell label="For sale">
        <Switch on={p.active} label={`${p.name} is for sale`} onChange={(active) => onPatch(p.id, { active })} />
      </Cell>
    </li>
  );
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs text-ink-faint md:hidden">{label}</span>
      {children}
    </div>
  );
}

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 rounded-full transition-colors duration-150 ease-expo ${on ? "bg-ink" : "bg-line-strong"}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-raised shadow-soft transition-transform duration-150 ease-expo ${
          on ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

function InlineNumber({
  label,
  value,
  step,
  format,
  onSave,
}: {
  label: string;
  value: number;
  step: number;
  format: (v: number) => string;
  onSave: (v: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const id = useId();

  if (!editing) {
    return (
      <button
        type="button"
        aria-label={`${label}: ${format(value)}. Edit`}
        onClick={() => {
          setText(String(value));
          setEditing(true);
        }}
        className="group -mx-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-mono tabular-nums transition-colors duration-150 hover:bg-sunk"
      >
        {format(value)}
        <PencilSimpleIcon size={13} className="text-ink-faint opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
      </button>
    );
  }

  const commit = () => {
    const v = Number(text.replace(",", "."));
    setEditing(false);
    if (Number.isFinite(v) && v >= 0 && v !== value) onSave(v);
  };
  return (
    <input
      id={id}
      aria-label={label}
      autoFocus
      type="number"
      inputMode="decimal"
      min={0}
      step={step}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setEditing(false);
      }}
      className="h-9 w-24 rounded-lg bg-raised px-2 font-mono tabular-nums ring-2 ring-accent focus:outline-none"
    />
  );
}

function AddProduct({
  categories,
  onCreate,
}: {
  categories: string[];
  onCreate: (body: Patch, photo: File | null) => Promise<boolean>;
}) {
  const [f, setF] = useState({ name: "", category: "", price_euros: "", unit: "", stock: "0" });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const [busy, setBusy] = useState(false);
  const listId = useId();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    await onCreate(
      {
        ...f,
        price_euros: f.price_euros.replace(",", "."),
        stock: Number(f.stock),
      },
      file,
    );
    setBusy(false);
  }

  return (
    <Bezel className="animate-drop-in">
      <form onSubmit={submit} className="grid gap-5 p-6 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2 lg:col-span-3">
          <TextField label="Name" required value={f.name} onChange={set("name")} />
        </div>
        <div className="lg:col-span-1">
          <TextField label="Category" list={listId} placeholder="Bakery" value={f.category} onChange={set("category")} />
          <datalist id={listId}>
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <TextField label="Price (EUR)" required inputMode="decimal" placeholder="2.50" value={f.price_euros} onChange={set("price_euros")} />
        <TextField label="Sold per" placeholder="kg, each, pack" value={f.unit} onChange={set("unit")} />
        <TextField label="Starting stock" type="number" min={0} value={f.stock} onChange={set("stock")} />
        <div className="sm:col-span-2 lg:col-span-4">
          <span className="mb-1.5 block text-sm font-medium">Photo (optional)</span>
          <div className="flex items-center gap-4">
            <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-sunk text-ink-faint ring-1 ring-line">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Chosen photo" className="size-full object-cover" />
              ) : (
                <CameraIcon size={22} aria-hidden />
              )}
            </div>
            <div className="min-w-0">
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                id={`${listId}-photo`}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
                  {file ? "Choose another" : "Choose photo"}
                </Button>
                {file && (
                  <button
                    type="button"
                    className="text-sm text-ink-soft underline-offset-4 hover:text-bad hover:underline"
                    onClick={() => {
                      setFile(null);
                      if (fileInput.current) fileInput.current.value = "";
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-sm text-ink-faint">
                {file ? file.name : "JPG, PNG or WebP. It is resized automatically. Without one, the shop shows a tinted tile."}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-end sm:col-span-2">
          <Button type="submit" variant="accent" loading={busy} className="w-full">
            Add product
          </Button>
        </div>
      </form>
    </Bezel>
  );
}
