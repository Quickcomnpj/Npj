# Click2Have
Local-shop marketplace for Nepalgunj, Nepal. Sellers own stock and fulfil their own orders; delivery can be by platform rider or shop delivery.

## Stack
React + TypeScript + Vite, Supabase Auth/Postgres, Cloudflare Pages.

## Run locally
npm install
cp .env.example .env.local
npm run dev

Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Never expose the Supabase service-role key in browser code.

## Database
Apply supabase/migrations/202612270001_initial_marketplace.sql in the Supabase SQL editor. This is a starting schema, not a production security review. Add secure role provisioning, admin moderation and a transactional order RPC (server-side price and stock validation) before live orders.

## Cloudflare Pages
Build command: npm run build
Output directory: dist
Environment variables: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY

Launch decisions: Nepalgunj; no warehouse; seller-owned inventory; single-shop order; COD first; eSewa/Khalti later after merchant onboarding.