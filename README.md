# FlexWrk 2.0 — Modern Freelance Marketplace

FlexWrk 2.0 is a full-stack freelance marketplace built with **React 19 + TypeScript + Vite + Tailwind CSS**, **Node.js + Express + TypeScript**, and **PostgreSQL + Auth + Realtime + Storage** (via **Supabase**), deployed completely on **Render**.

## Monorepo Layout

```text
flexwrk-514/
├── client/      # React + TypeScript + Tailwind SPA (Render Static Site)
├── server/      # Node.js + Express + Zod REST & Escrow API (Render Web Service)
├── supabase/    # PostgreSQL migrations, RLS policies, full-text search & storage buckets
└── render.yaml  # Render Blueprint deploying both frontend & backend
```

## 1. Local Development Setup

### A. Supabase (PostgreSQL + Auth + Realtime + Storage)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the migration files in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_indexes_and_search.sql`
   - `supabase/migrations/004_storage_buckets.sql`
3. (Optional) Enable **Google OAuth** under **Authentication → Sign In / Providers → Google**.

### B. Configure Environment Variables
1. Copy `server/.env.example` → `server/.env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
2. Copy `client/.env.example` → `client/.env` and fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL=http://localhost:4000`.

### C. Run Locally
```bash
npm run install:all
npm run dev:server   # Terminal 1: Express API on http://localhost:4000
npm run dev:client   # Terminal 2: Vite app on http://localhost:5173
```

## 2. Production Deployment on Render (100% Free Tier)

### Option A: One-Click Blueprint (`render.yaml`)
1. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint**.
2. Connect your GitHub repository (`Raja-2406/flexwrk-514`). Render automatically detects `render.yaml` and creates both `flexwrk-api` (Web Service) and `flexwrk-web` (Static Site).
3. Fill in the prompted environment variables:
   - On `flexwrk-api`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CLIENT_URL` (your `flexwrk-web` URL).
   - On `flexwrk-web`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` (your `flexwrk-api` URL).
4. In **Supabase → Authentication → URL Configuration**, set **Site URL** to your Render `flexwrk-web` URL and add `https://your-flexwrk-web.onrender.com/onboarding` to **Redirect URLs**.

## 3. Quality Checks
```bash
npm run build
npm run lint
npm test
```
