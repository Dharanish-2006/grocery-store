// Usage: node --env-file=.env.local scripts/setup-db.mjs
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Put it in .env.local first.");
  process.exit(1);
}

const sql = neon(url);

async function runFile(path) {
  const text = readFileSync(new URL(path, import.meta.url), "utf8");
  // Split on semicolons that end a statement (our files have no ; inside strings).
  const statements = text
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const stmt of statements) {
    await sql.query(stmt);
  }
}

await runFile("../db/schema.sql");
console.log("Schema ready.");
await runFile("../db/seed.sql");
console.log("Sample products inserted (only if the table was empty).");
