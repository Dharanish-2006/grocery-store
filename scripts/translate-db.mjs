// Usage: node --env-file=.env.local scripts/translate-db.mjs
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Put it in .env.local first.");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);
const text = readFileSync(new URL("../db/translate-to-english.sql", import.meta.url), "utf8");
const stmt = text.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n").trim().replace(/;$/, "");
const rows = await sql.query(stmt + " RETURNING p.id");
console.log(`Renamed ${rows.length} products.`);
