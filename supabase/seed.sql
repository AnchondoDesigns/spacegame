-- seed.sql
-- Demo seed data: categories ONLY.
-- Resource content is loaded separately by a Node script -- DO NOT seed resources here.
-- Idempotent: re-running updates existing rows by slug.

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
insert into public.categories (slug, name, description, icon, color, sort_order)
values
  ('sop-manual',       'SOP Manual',
   'Standard operating procedures for day-to-day cultivation and facility tasks.',
   'BookOpenText', '#16a34a', 10),
  ('dutchie',          'Dutchie POS',
   'Point-of-sale, inventory, and Dutchie platform training for retail and back-of-house.',
   'ShoppingCart', '#7c3aed', 20),
  ('audit-compliance', 'Audit & Compliance',
   'State regulations, METRC tracking, recordkeeping, and audit-readiness guidance.',
   'ShieldCheck', '#dc2626', 30),
  ('cultivation',      'Cultivation',
   'Plant care, environment control, IPM, feeding, and harvest best practices.',
   'Sprout', '#65a30d', 40),
  ('safety',           'Safety',
   'Workplace safety, PPE, hazardous materials handling, and emergency procedures.',
   'HardHat', '#ea580c', 50)
on conflict (slug) do update
set name        = excluded.name,
    description = excluded.description,
    icon        = excluded.icon,
    color       = excluded.color,
    sort_order  = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Demo users / profiles
-- ---------------------------------------------------------------------------
-- Profiles are created automatically by the handle_new_user() trigger when a
-- user signs up through Supabase Auth. You cannot insert auth.users rows from
-- plain SQL here in a portable way, so create the demo accounts via:
--   * Supabase Studio -> Authentication -> Add user, or
--   * the Auth admin API / `supabase` CLI, or
--   * your app's sign-up flow.
--
-- Everyone starts as 'staff'. To promote a demo manager after they have signed
-- up, run an UPDATE keyed on their email, e.g.:
--
--   update public.profiles
--   set role = 'manager'
--   where email = 'manager@example.com';
--
-- (You may also backfill full_name the same way if it was not provided at sign-up.)
