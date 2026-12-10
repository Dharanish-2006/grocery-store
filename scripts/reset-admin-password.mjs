// Forgot the admin password? Run this on your own computer:
//   node --env-file=.env.local scripts/reset-admin-password.mjs
// It removes the password saved in the app, so the ADMIN_PASSWORD value from
// your environment works again, and signs out every admin session.
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Put it in .env.local first.");
  process.exit(1);
}
const sql = neon(url);
await sql`CREATE TABLE IF NOT EXISTS admin_credentials (
  id INT PRIMARY KEY CHECK (id = 1), password_hash TEXT NOT NULL, changed_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
await sql`DELETE FROM admin_credentials WHERE id = 1`;
console.log(
  process.env.ADMIN_PASSWORD
    ? "Done. Sign in with the ADMIN_PASSWORD from your environment, then choose a new password in Account."
    : "Done, but ADMIN_PASSWORD is empty. Set it (locally and in Vercel), then sign in.",
);
