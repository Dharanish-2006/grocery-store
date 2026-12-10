# Neighbourhood Grocer — grocery e-commerce + live dashboard

Next.js (App Router) + Neon Postgres, designed to run on free tiers.

- `/` — storefront: catalogue, search, categories, cart, checkout (pickup or delivery, pay on pickup/delivery). **Customers must sign in (email + password, or Google) to place an order.**
- `/admin` — password-protected live dashboard: incoming orders (auto-refresh every 8 s, sound + banner on new order), order status flow, inventory editing, low-stock alerts, add/hide products

## Run locally

```bash
npm install
cp .env.example .env.local        # fill in the 3 values
node --env-file=.env.local scripts/setup-db.mjs   # creates tables + 15 sample products
npm run dev
```

**Upgrading an existing database?** Re-run `node --env-file=.env.local scripts/setup-db.mjs`. It is safe to repeat: it adds the `users` table and `orders.user_id` and leaves your products and orders alone.

## Design

The UI follows `PRODUCT.md` (audience, tone) and `DESIGN.md` (colour, type, motion tokens). Products show a tinted icon tile by default; admins upload real photos from the Inventory tab (click a product's thumbnail or "Add photo", or choose one in the New product form). There are no image links: photos are resized in the browser (max 900px, WebP), checked by file signature on the server, and stored in Cloudinary (see below). The admin dashboard is called Counter, refreshes every 8 seconds while the tab is visible, and can play a chime for new orders.

## Deploy (free)

1. Create a free project at neon.tech (pick the region closest to your customers). Copy the **pooled** connection string into `DATABASE_URL`.
2. Push this folder to a Git repo and import it in Vercel. Add the env vars `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET` (`openssl rand -hex 32`), and for Google sign-in `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `APP_URL` (your live address, e.g. `https://your-shop.vercel.app`, no trailing slash).
3. Open `/admin` and sign in.

## Customer accounts and Google sign-in (OAuth 2.0)

- **Email + password**: passwords are hashed with scrypt (random salt per user) and never stored in plain text. Sessions are signed, `httpOnly` cookies lasting 30 days.
- **Google**: OAuth 2.0 authorization-code flow with PKCE and a one-time `state` check. The server exchanges the code with Google, reads the profile and only accepts addresses Google reports as verified. The button is hidden until the Google variables are set.

**Set up Google (free):**
1. Google Cloud Console → create a project → *APIs & Services* → *OAuth consent screen* (set app name and support email).
2. *Credentials* → *Create credentials* → *OAuth client ID* → type **Web application**.
3. Under *Authorized redirect URIs* add `http://localhost:3000/api/auth/google/callback` and, once deployed, `https://YOUR-DOMAIN/api/auth/google/callback`. It must match `APP_URL` exactly.
4. Copy the client ID and secret into `.env.local` (and into Vercel).
5. While the consent screen is in *Testing* only the test users you list can sign in; click *Publish app* to open it to everyone (the basic `openid email profile` scopes don't need Google's review).

**Behaviour to know about**
- There is no email verification or password reset yet (both need an email service). Anyone can register with any address.
- If someone signs in with Google using an email that already has a password account, the two are merged and the **password is removed**. Google has proven the address, and the old password may have been set by someone else. That customer then signs in with Google.
- Orders are linked to the account (`orders.user_id`). A customer "My orders" page is not built yet.

## ⚠️ "Zero cost" — what is and isn't true

- **Vercel Hobby is for non-commercial use only.** A shop taking real orders is commercial, so you need Vercel Pro (about $20/month) **or** host on a free tier that allows commercial use (Cloudflare Pages/Workers, Netlify, Render static+functions). Don't run a real shop on Hobby.
- **Neon free** scales to zero after ~5 min idle, so the first request after a quiet period takes ~1 s longer. Free compute is capped (~100 compute-hours/month): fine for a small shop, but a dashboard tab left open 24/7 keeps the database awake. The dashboard only polls while its tab is visible.
- **Payments are not online yet** — orders are paid at pickup/delivery. Stripe has no monthly fee but charges per transaction; it's the natural next step.
- No domain is included (`*.vercel.app` is free; a custom `.fr` costs ~€7–10/year).

## Things to do before taking real orders

- Legal pages: terms of sale and a privacy policy (e.g. GDPR if you serve EU customers) — checkout stores names, phones and addresses.
- Prices are shown VAT-inclusive and in euros (change `currency` in `lib/format.ts` for another currency); add a VAT breakdown on receipts if required.
- Add rate-limiting (e.g. Vercel Firewall or Upstash) on `POST /api/orders`, `/api/auth/login`, `/api/auth/register` and `/api/admin/login`; login currently only adds a delay on failure.
- Back up the database (Neon has point-in-time restore on the free plan, with a short window).
- Consider an email/SMS/WhatsApp notification to the owner for new orders; the dashboard only alerts while open.

## How overselling is prevented

`products.stock` has `CHECK (stock >= 0)`. Placing an order is a single SQL statement that decrements stock, inserts the order and its lines, and computes the total from database prices. If any line would take stock below zero, the whole statement fails and nothing is saved. Cancelling an order returns the stock once.

## Product photos (Cloudinary)

1. Create a free account at cloudinary.com.
2. Dashboard > Settings > API Keys: copy the cloud name, API key and API secret.
3. Put them in `.env.local` and in Vercel as `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, then redeploy.
4. Re-run `node --env-file=.env.local scripts/setup-db.mjs` once (adds `products.image_public_id`).

Photos are uploaded by the server with a signed request, so the secret never reaches the browser. They are stored as `grocery/product-<id>` and served through Cloudinary's CDN with automatic format and quality. Without the keys, uploads show a clear error and the shop keeps its tinted tiles.

## Admin password

- **Change it:** sign in to `/admin`, open the **Account** tab, enter the current password and a new one (10+ characters). The new password is stored as a salted scrypt hash in Neon and every other signed-in device is signed out. Needs the database setup script to have been re-run once (adds `admin_credentials`).
- **Forgot it:** on your own computer run `node --env-file=.env.local scripts/reset-admin-password.mjs`. It clears the saved password so the `ADMIN_PASSWORD` environment value works again, and signs everyone out. Sign in, then pick a new one in Account.
- There is no emailed reset link, because that needs a paid email service. Whoever controls the database and the environment variables controls the admin account.
