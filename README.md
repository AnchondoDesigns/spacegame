# Rare & Exotic — Cultivation Training & Compliance

A modern learning & compliance platform for the Rare & Exotic Farms cultivation
team. Every team member dedicates ~1 hour a week to training — from the SOP
manual, Dutchie how-tos, audit/compliance material, and cultivation best
practices — then **signs and describes what they learned**. Managers get a live
compliance view and exportable, auditable records.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS v4 + Supabase**
(Postgres, Auth, Row Level Security).

---

## ✨ Features

**For staff**
- **Weekly training tracker** — clear "this week complete / outstanding" status; log any day before the week ends.
- **Learning Log with e-signature** — pick a library resource (or "something else"), write what you learned (required), record time spent, and sign. Submissions are timestamped and **locked** (immutable) for compliance.
- **Resource Library** — categorized SOPs, Dutchie videos/links, audit & compliance, cultivation, and safety. Full in-app articles + external links.
- **Personal history** — streaks, completion rate, time invested, and manager sign-offs.

**For managers**
- **Team Overview** — an 8-week compliance grid (who logged which week) with streaks and outstanding counts.
- **Compliance Reports** — filter by team member and date range, **review & sign off** on entries, and **export to CSV** (or print to PDF) for inspections.
- **Manage Resources** — full CRUD for the library with draft/publish control.

**Platform**
- Role-based access (`staff` / `manager`) enforced by Postgres **Row Level Security** — staff only ever see their own logs.
- Append-only training records with server timestamps and typed e-signatures.
- Light/dark theme, responsive, accessible. All brand colors/fonts are tokenized in `src/app/globals.css` for easy re-skinning.

---

## 🚀 Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Create a Supabase project
Create a project at [supabase.com](https://supabase.com). From **Settings → API**, copy:
- Project URL
- `anon` public key
- `service_role` key (secret)

### 3. Configure environment
```bash
cp .env.example .env.local
```
Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY`.

### 4. Apply the database schema
In the Supabase **SQL Editor**, run these files **in order** (see
[`supabase/README.md`](supabase/README.md) for details, or use the Supabase CLI):
1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_rls.sql`
3. `supabase/migrations/0003_functions_triggers.sql`
4. `supabase/seed.sql` (creates the 5 categories)

### 5. Seed the training library
Loads the 25 starter resources from `content/seed-resources.json`:
```bash
npm run seed
```

### 6. Run it
```bash
npm run dev
```
Open http://localhost:3000.

### 7. Create users & promote a manager
Sign up from the app (`/signup`). A profile is created automatically. To make
someone a manager, run in the Supabase SQL editor:
```sql
update public.profiles set role = 'manager' where email = 'you@rareandexotic.com';
```

> **Email confirmation:** by default Supabase sends a confirmation email. For
> quick internal testing you can disable "Confirm email" under
> **Authentication → Providers → Email**, or use the magic link.

---

## 🎨 Branding / theming

The Rare & Exotic look is driven entirely by design tokens in
[`src/app/globals.css`](src/app/globals.css) (`:root` for light, `.dark` for
dark) plus the logo in [`src/components/brand.tsx`](src/components/brand.tsx).
Swap the hex values / fonts there to match the main website exactly — no
component changes required. Fonts are set in `src/app/layout.tsx`
(Fraunces for display, Inter for body).

---

## 🗄️ Project structure

```
src/
  app/
    (auth)/login, signup        Auth screens (split-panel brand layout)
    (app)/                      Authenticated app (sidebar shell)
      dashboard/                Staff home: weekly status, streak, stats
      log/                      Log training (e-sign) + personal history
      resources/                Library + resource detail
      admin/                    Manager: overview, reports, manage resources
    auth/callback/              Supabase email/magic-link code exchange
  components/                   UI primitives, shell, brand, markdown
  lib/
    supabase/                   Browser/server/middleware clients
    auth.ts, week.ts, training.ts, utils.ts
    database.types.ts           Typed schema
supabase/                       SQL migrations, RLS, functions, seed
content/                        Seed learning content (JSON)
scripts/seed.mjs                Loads content into Supabase
```

## 🚢 Deploy
Deploy to Vercel and add the three env vars in the project settings. Set the
Supabase **Auth → URL Configuration** Site URL and redirect URLs to your
deployed domain (including `/auth/callback`).
