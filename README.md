# FlexWrk 2.0 — Modern Freelance Marketplace

FlexWrk 2.0 is a full-stack freelance marketplace built with **React 19 + TypeScript + Vite + Tailwind CSS** (deployed on **Vercel**), **Node.js + Express + TypeScript** (deployed on **Render**), and **PostgreSQL + Auth + Realtime + Storage** (via **Supabase**).

## Monorepo Layout

```text
flexwrk-514/
├── client/      # React + TypeScript + Tailwind SPA (Vercel)
├── server/      # Node.js + Express + Zod REST & Escrow API (Render)
├── supabase/    # PostgreSQL migrations, RLS policies, full-text search & storage buckets
└── render.yaml  # Render Blueprint for backend deployment
```

## 1. Local Development Setup

### A. Supabase (PostgreSQL + Auth + Realtime + Storage)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the migration files in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_indexes_and_search.sql`
   - `supabase/migrations/004_storage_buckets.sql`
3. (Optional) Enable **Google OAuth** under **Authentication → Providers → Google** and add `http://localhost:5173/onboarding` and your Vercel URL to Redirect URLs.

### B. Configure Environment Variables
1. Copy `server/.env.example` → `server/.env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
2. Copy `client/.env.example` → `client/.env` and fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL=http://localhost:4000`.

### C. Run Locally
```bash
npm run install:all
npm run dev:server   # Terminal 1: Express API on http://localhost:4000
npm run dev:client   # Terminal 2: Vite app on http://localhost:5173
```

## 2. Production Deployment (Zero-Cost Tiers)

### Backend on Render (`server/`)
1. Push this repo to GitHub.
2. Create a new **Web Service** on [render.com](https://render.com) (or import `render.yaml`):
   - **Root Directory:** `server`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CLIENT_URL` (your Vercel URL), `PAYMENT_MODE=simulated` (or `stripe` / `razorpay` with test keys).

### Frontend on Vercel (`client/`)
1. Import the GitHub repo in [vercel.com](https://vercel.com):
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Add environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` (your Render URL), `VITE_PAYMENT_MODE=simulated`.
3. `client/vercel.json` handles SPA client-side routing automatically.

## 3. Quality Checks
```bash
npm run build
npm run lint
npm test
```
