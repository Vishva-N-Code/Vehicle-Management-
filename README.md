# Vehicle Daily Entry Management System

A lightweight, fast, responsive, and installable (PWA) Vehicle Daily Entry Management System backed by Supabase (PostgreSQL + Auth + Row Level Security).

## Features

- **Centralized Cloud Database (Supabase / PostgreSQL)**: All records persist across devices, browsers, and reinstalls.
- **5 Pre-Configured Vehicles**: `Liugong 1`, `Liugong 2`, `Voltas 5`, `Tailift`, `Baoli`.
- **Fast Daily Entry Form**:
  - Auto-populates current date with both date picker and manual `DD/MM/YYYY` entry.
  - Autocomplete suggestions for Company Name, Party Name (optional), and Operator Name.
  - Flexible numeric Shift input (`0`, `0.5`, `1`, `1.5`, `2`, `2.5`, `3`, or any custom number).
  - `SAVE` and `SAVE & ADD ANOTHER` workflow.
  - Allows multiple entries on the same date for the same vehicle or operator, while preventing accidental double-click duplicates via `client_request_id`.
- **Universal Multi-Keyword Search**:
  - Case-insensitive partial matching across Date, Vehicle, Company, Party, and Operator (including multi-keyword queries such as `Kumar Liugong`).
  - Backed by PostgreSQL `pg_trgm` GIN indexes and server-side pagination (`search_daily_entries` RPC).
- **Vehicle-Specific History**:
  - Dedicated view per vehicle with date filter, search within vehicle, sorting (`Date`, `Company`, `Operator`), edit, and delete with confirmation.
- **Export to CSV**: Excel-compatible UTF-8 BOM CSV export of all records, search results, or vehicle history.
- **Installable PWA**: Works standalone on Windows, Android, and iOS. Light theme by default with optional Dark mode.

---

## 1. Supabase Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Copy and run the entire contents of [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
   - This creates `vehicles`, `operators`, `companies`, `parties`, `daily_entries`, trigram search indexes, lookup-sync triggers, RLS policies, and the `get_vehicle_entry_counts` / `search_daily_entries` RPCs.
4. In **Project Settings → API**, copy your **Project URL** and **anon public key**.

---

## 2. Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Set:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

---

## 3. Local Development & Testing

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

---

## 4. Free-Tier Deployment

### Option A: Vercel
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [vercel.com](https://vercel.com).
3. Framework preset: **Vite** (`npm run build`, output directory: `dist`).
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Environment Variables**.
5. Deploy.

### Option B: Cloudflare Pages
1. Connect your repository in Cloudflare Dashboard → **Workers & Pages**.
2. Build command: `npm run build`
3. Build output directory: `dist`
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Settings → Environment variables**.
5. Deploy.
