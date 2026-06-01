# Supabase Database Layer

Database for the cannabis cultivation staff **Training & Compliance** platform.

## Files

| File | Purpose |
| --- | --- |
| `migrations/0001_init.sql` | Enums, tables, constraints, indexes. |
| `migrations/0002_rls.sql` | Enables Row Level Security and defines all policies. |
| `migrations/0003_functions_triggers.sql` | Functions & triggers (`is_manager`, `current_training_week`, `handle_new_user`, `set_updated_at`). |
| `seed.sql` | Demo categories (idempotent). Resource content is loaded by a separate Node script. |

## Apply order

Apply the migrations **in numeric order**:

1. `0001_init.sql`
2. `0002_rls.sql`
3. `0003_functions_triggers.sql`

> `0002_rls.sql` references `public.is_manager(uuid)`, which is created in
> `0003`. Postgres only resolves function bodies inside policies at evaluation
> time, so applying `0002` before `0003` succeeds — but to be safe you may run
> `0003` before `0002`. The numeric order above works either way.

Then run `seed.sql`.

All scripts are idempotent and safe to re-run (guarded enum creation,
`CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`,
`DROP POLICY IF EXISTS` before `CREATE POLICY`, and `ON CONFLICT` upserts).

---

## Option A — Supabase SQL Editor (Studio)

1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor → New query**.
3. Paste the contents of `migrations/0001_init.sql` and click **Run**.
4. Repeat for `migrations/0002_rls.sql`, then `migrations/0003_functions_triggers.sql`.
5. Finally paste and run `seed.sql`.

---

## Option B — Supabase CLI

```bash
# From the project root (the directory that contains supabase/).
supabase link --project-ref <your-project-ref>

# Push all migrations in supabase/migrations in order:
supabase db push

# Apply the seed (idempotent):
supabase db execute --file supabase/seed.sql
```

For local development:

```bash
supabase start          # boots local Postgres; applies migrations + seed.sql
supabase db reset       # re-applies all migrations and re-runs seed.sql
```

---

## Demo users

There is **no** seeded `auth.users` data. Profiles are created automatically by
the `handle_new_user()` trigger whenever someone signs up through Supabase Auth.

1. Create demo accounts via **Studio → Authentication → Add user**, the Auth
   admin API, the CLI, or your app's sign-up flow. Pass `full_name` in the
   user metadata if you want it populated.
2. Everyone starts as `staff`. Promote a manager by email:

   ```sql
   update public.profiles
   set role = 'manager'
   where email = 'manager@example.com';
   ```

---

## Schema overview

- **profiles** — one row per auth user (`id` = `auth.users.id`); holds `role`
  (`staff` | `manager`).
- **categories** — resource taxonomy (`slug`, `name`, lucide `icon`, hex `color`).
- **resources** — training library items (`article` | `video` | `link` |
  `document`); only `is_published` items are visible to staff.
- **training_logs** — weekly learning log + typed e-signature. **Append-only /
  immutable**: there are no UPDATE or DELETE policies, so submitted logs cannot
  be changed or removed by anyone via the API.
- **log_reviews** — manager acknowledgement of a staff log (`unique(log_id, reviewer_id)`).

### RLS summary

| Table | SELECT | INSERT | UPDATE | DELETE |
| --- | --- | --- | --- | --- |
| profiles | own row or manager | self (`id = auth.uid()`) | own row or manager | — |
| categories | any authenticated | manager | manager | manager |
| resources | published, or manager | manager | manager | manager |
| training_logs | own rows or manager | own (`user_id = auth.uid()`) | **denied (immutable)** | **denied (immutable)** |
| log_reviews | manager, or owner of the log | manager (self as reviewer) | manager (self) | manager (self) |

### Helper functions

- `public.is_manager(uid uuid) → boolean` — `SECURITY DEFINER`, `STABLE`; used
  inside policies to check the manager role without recursive RLS evaluation.
- `public.current_training_week() → date` — Monday of the current ISO week.
- `public.handle_new_user()` — `AFTER INSERT` trigger on `auth.users` that
  inserts the matching `profiles` row.
- `public.set_updated_at()` — `BEFORE UPDATE` trigger maintaining `updated_at`
  on `profiles` and `resources`.
