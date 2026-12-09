import { createHash } from "node:crypto";

// Minimal signed Cloudinary client (no SDK). Credentials stay on the server.
function config() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return null;
  return { cloud, key, secret };
}

export const cloudinaryReady = () => config() !== null;

function sign(params: Record<string, string>, secret: string) {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

export const publicIdFor = (productId: number) => `grocery/product-${productId}`;

// Upload (or overwrite) a product photo. Returns an optimised delivery URL.
export async function uploadPhoto(productId: number, bytes: Uint8Array, mime: string) {
  const c = config();
  if (!c) throw new Error("Cloudinary is not configured");
  const public_id = publicIdFor(productId);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signed = { invalidate: "true", overwrite: "true", public_id, timestamp };
  const form = new FormData();
  form.set("file", new Blob([Buffer.from(bytes)], { type: mime }), "photo");
  form.set("api_key", c.key);
  form.set("signature", sign(signed, c.secret));
  for (const [k, v] of Object.entries(signed)) form.set(k, v);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`, {
    method: "POST",
    body: form,
  });
  const j = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !j.secure_url) throw new Error(j.error?.message ?? "Cloudinary upload failed");
  // f_auto/q_auto serve WebP/AVIF at a sensible quality; w_800 caps the size.
  return { url: j.secure_url.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_800/"), public_id };
}

export async function deletePhoto(public_id: string) {
  const c = config();
  if (!c) throw new Error("Cloudinary is not configured");
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signed = { invalidate: "true", public_id, timestamp };
  const body = new URLSearchParams({ ...signed, api_key: c.key, signature: sign(signed, c.secret) });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/destroy`, { method: "POST", body });
  if (!res.ok) throw new Error("Cloudinary delete failed");
}
