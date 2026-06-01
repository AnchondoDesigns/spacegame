-- Rare & Exotic — Training & Compliance: COMPLETE one-shot setup
-- Paste this entire file into the Supabase SQL Editor and Run.
-- Safe to re-run (idempotent). Creates schema, RLS, functions, the 5
-- categories, and all training resources. After running, promote yourself:
--   update public.profiles set role = 'manager' where email = 'you@example.com';

-- ============================================================
-- migrations/0001_init.sql
-- ============================================================
-- 0001_init.sql
-- Cannabis Cultivation Staff Training & Compliance platform
-- Core schema: enums, tables, constraints, indexes.
-- Idempotent / safe to re-run.

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto"; -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- Enums (guarded so re-running does not error)
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('staff', 'manager');
  end if;
end$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'resource_type') then
    create type public.resource_type as enum ('article', 'video', 'link', 'document');
  end if;
end$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'log_status') then
    create type public.log_status as enum ('submitted');
  end if;
end$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  role        public.user_role not null default 'staff',
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  description text,
  icon        text,          -- lucide icon name
  color       text,          -- hex color
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- resources
-- ---------------------------------------------------------------------------
create table if not exists public.resources (
  id                uuid primary key default gen_random_uuid(),
  category_id       uuid references public.categories(id) on delete set null,
  title             text not null,
  type              public.resource_type not null default 'article',
  url               text,
  summary           text,
  body_markdown     text,
  estimated_minutes int not null default 15,
  tags              text[] not null default '{}',
  file_path         text,    -- Supabase Storage path for uploaded documents
  is_published      boolean not null default true,
  created_by        uuid references public.profiles(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- training_logs  (append-only / immutable once submitted)
-- ---------------------------------------------------------------------------
create table if not exists public.training_logs (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references public.profiles(id) on delete cascade,
  training_week         date not null,  -- Monday of the ISO week this log counts toward
  resource_id           uuid references public.resources(id) on delete set null,
  custom_resource_title text,           -- used when the source isn't in the library
  description           text not null,
  minutes_spent         int not null default 60,
  signature_name        text not null,  -- typed e-signature
  signed_at             timestamptz not null default now(),
  status                public.log_status not null default 'submitted',
  created_at            timestamptz not null default now(),
  constraint training_logs_description_min_len check (char_length(description) >= 20),
  constraint training_logs_minutes_positive   check (minutes_spent > 0),
  constraint training_logs_source_present      check (resource_id is not null or custom_resource_title is not null)
);

-- ---------------------------------------------------------------------------
-- log_reviews  (manager sign-off / acknowledgement of a staff log)
-- ---------------------------------------------------------------------------
create table if not exists public.log_reviews (
  id              uuid primary key default gen_random_uuid(),
  log_id          uuid not null references public.training_logs(id) on delete cascade,
  reviewer_id     uuid not null references public.profiles(id) on delete cascade,
  note            text,
  acknowledged_at timestamptz not null default now(),
  unique (log_id, reviewer_id)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_resources_category_id      on public.resources (category_id);
create index if not exists idx_resources_is_published     on public.resources (is_published);
create index if not exists idx_resources_created_by       on public.resources (created_by);
create index if not exists idx_resources_tags             on public.resources using gin (tags);

create index if not exists idx_training_logs_user_week    on public.training_logs (user_id, training_week);
create index if not exists idx_training_logs_resource_id  on public.training_logs (resource_id);
create index if not exists idx_training_logs_training_week on public.training_logs (training_week);

create index if not exists idx_log_reviews_log_id         on public.log_reviews (log_id);
create index if not exists idx_log_reviews_reviewer_id    on public.log_reviews (reviewer_id);

create index if not exists idx_categories_sort_order      on public.categories (sort_order);


-- ============================================================
-- migrations/0002_rls.sql
-- ============================================================
-- 0002_rls.sql
-- Row Level Security: enable RLS and define policies for all tables.
-- Idempotent (DROP POLICY IF EXISTS before CREATE POLICY).
-- Depends on public.is_manager(uuid) from 0003_functions_triggers.sql.

-- ---------------------------------------------------------------------------
-- Enable RLS
-- ---------------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.categories    enable row level security;
alter table public.resources     enable row level security;
alter table public.training_logs enable row level security;
alter table public.log_reviews   enable row level security;

-- ===========================================================================
-- profiles
-- ===========================================================================
-- SELECT: own row, or managers can read all.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_manager(auth.uid()));

-- INSERT: fallback for self-insert (normally handled by handle_new_user trigger).
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
  for insert
  to authenticated
  with check (id = auth.uid());

-- UPDATE: users update their own row; managers update any row.
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update
  to authenticated
  using (id = auth.uid() or public.is_manager(auth.uid()))
  with check (id = auth.uid() or public.is_manager(auth.uid()));

-- ===========================================================================
-- categories
-- ===========================================================================
-- SELECT: any authenticated user.
drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories
  for select
  to authenticated
  using (true);

-- INSERT / UPDATE / DELETE: managers only.
drop policy if exists categories_insert on public.categories;
create policy categories_insert on public.categories
  for insert
  to authenticated
  with check (public.is_manager(auth.uid()));

drop policy if exists categories_update on public.categories;
create policy categories_update on public.categories
  for update
  to authenticated
  using (public.is_manager(auth.uid()))
  with check (public.is_manager(auth.uid()));

drop policy if exists categories_delete on public.categories;
create policy categories_delete on public.categories
  for delete
  to authenticated
  using (public.is_manager(auth.uid()));

-- ===========================================================================
-- resources
-- ===========================================================================
-- SELECT: authenticated users see published resources; managers see all.
drop policy if exists resources_select on public.resources;
create policy resources_select on public.resources
  for select
  to authenticated
  using (is_published = true or public.is_manager(auth.uid()));

-- INSERT / UPDATE / DELETE: managers only.
drop policy if exists resources_insert on public.resources;
create policy resources_insert on public.resources
  for insert
  to authenticated
  with check (public.is_manager(auth.uid()));

drop policy if exists resources_update on public.resources;
create policy resources_update on public.resources
  for update
  to authenticated
  using (public.is_manager(auth.uid()))
  with check (public.is_manager(auth.uid()));

drop policy if exists resources_delete on public.resources;
create policy resources_delete on public.resources
  for delete
  to authenticated
  using (public.is_manager(auth.uid()));

-- ===========================================================================
-- training_logs  (immutable: INSERT + SELECT only; no UPDATE/DELETE policies)
-- ===========================================================================
-- INSERT: a user can only insert logs for themselves.
drop policy if exists training_logs_insert_own on public.training_logs;
create policy training_logs_insert_own on public.training_logs
  for insert
  to authenticated
  with check (user_id = auth.uid());

-- SELECT: own logs, or managers can read all.
drop policy if exists training_logs_select on public.training_logs;
create policy training_logs_select on public.training_logs
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_manager(auth.uid()));

-- NOTE: intentionally NO UPDATE and NO DELETE policies. With RLS enabled and no
-- permissive policy for those commands, all UPDATE/DELETE are denied, enforcing
-- immutability once a log is submitted.

-- ===========================================================================
-- log_reviews  (manager-managed acknowledgements)
-- ===========================================================================
-- SELECT: managers read all; staff read reviews of their own logs.
drop policy if exists log_reviews_select on public.log_reviews;
create policy log_reviews_select on public.log_reviews
  for select
  to authenticated
  using (
    public.is_manager(auth.uid())
    or exists (
      select 1
      from public.training_logs tl
      where tl.id = log_reviews.log_id
        and tl.user_id = auth.uid()
    )
  );

-- INSERT / UPDATE / DELETE: managers only, acting as themselves.
drop policy if exists log_reviews_insert on public.log_reviews;
create policy log_reviews_insert on public.log_reviews
  for insert
  to authenticated
  with check (public.is_manager(auth.uid()) and reviewer_id = auth.uid());

drop policy if exists log_reviews_update on public.log_reviews;
create policy log_reviews_update on public.log_reviews
  for update
  to authenticated
  using (public.is_manager(auth.uid()) and reviewer_id = auth.uid())
  with check (public.is_manager(auth.uid()) and reviewer_id = auth.uid());

drop policy if exists log_reviews_delete on public.log_reviews;
create policy log_reviews_delete on public.log_reviews
  for delete
  to authenticated
  using (public.is_manager(auth.uid()) and reviewer_id = auth.uid());


-- ============================================================
-- migrations/0003_functions_triggers.sql
-- ============================================================
-- 0003_functions_triggers.sql
-- Functions and triggers. Idempotent (CREATE OR REPLACE + guarded triggers).
-- Apply AFTER 0001_init.sql. May be applied before or after 0002_rls.sql.

-- ---------------------------------------------------------------------------
-- is_manager(uid) — SECURITY DEFINER helper used by RLS to avoid recursion.
-- ---------------------------------------------------------------------------
create or replace function public.is_manager(uid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = uid
      and p.role = 'manager'
  );
$$;

-- ---------------------------------------------------------------------------
-- current_training_week() — Monday (date) of the current ISO week.
-- Postgres week starts on Monday, so date_trunc('week', ...) gives Monday.
-- ---------------------------------------------------------------------------
create or replace function public.current_training_week()
returns date
language sql
stable
as $$
  select (date_trunc('week', now()))::date;
$$;

-- ---------------------------------------------------------------------------
-- handle_new_user() — AFTER INSERT trigger on auth.users that creates a
-- matching public.profiles row. Role defaults to 'staff'.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- set_updated_at() — generic updated_at maintenance trigger.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_resources_updated_at on public.resources;
create trigger set_resources_updated_at
  before update on public.resources
  for each row
  execute function public.set_updated_at();


-- ============================================================
-- seed.sql
-- ============================================================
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

-- ============================================================
-- Training library resources (generated from content/seed-resources.json)
-- Idempotent: each inserts only if no resource with the same title exists.
-- ============================================================
insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'sop-manual'), 'Cloning & Propagation SOP', 'article', null, 'Step-by-step standard operating procedure for taking healthy cuttings, rooting clones, and tagging propagation batches for traceability.', '# Cloning & Propagation SOP

Consistent, disease-free clones are the foundation of every successful crop. This SOP describes how to take cuttings, root them, and document each batch so it remains traceable from day one.

## Purpose & Scope

This procedure applies to all propagation staff taking cuttings from designated mother plants. The goal is healthy, uniform clones with documented lineage and minimal pest or pathogen risk.

## Materials

- Sanitized scalpel or pruning shears (70% isopropyl between cuts)
- Rooting medium (rockwool, peat plugs, or aeroponic cloner)
- Rooting hormone (gel or powder)
- Labeled domes/trays and plant tags
- Disposable gloves

## Procedure

1. **Select the mother plant.** Use only vigorous, pest-free mothers that have been topped and are in a vegetative state. Confirm the mother''s strain and source in the tracking system.
2. **Sanitize.** Wipe down the work surface and tools. Put on fresh gloves. Re-sanitize the blade between each mother plant to prevent cross-contamination.
3. **Take the cutting.** Select a healthy lower branch with at least two nodes. Cut at a 45-degree angle just below a node. Aim for a 4-6 inch cutting.
4. **Prep the cutting.** Remove lower leaves, leaving 2-3 upper leaves. Trim large fan leaves by about one-third to reduce transpiration stress.
5. **Apply hormone.** Dip the cut end in rooting hormone and immediately insert into pre-moistened medium.
6. **Set the environment.** Place under a humidity dome. Target 70-80% relative humidity and 72-78F. Use low-intensity light (fluorescent or low-DLI LED).
7. **Tag the batch.** Assign a batch ID and plant tags per state requirements. Record strain, mother source, date, and quantity in the seed-to-sale system before leaving the propagation room.

## Daily Monitoring

- Check humidity and temperature twice daily.
- Gradually vent the dome after roots appear (typically 7-14 days).
- Remove any wilted, moldy, or diseased cuttings immediately and log the disposal.

## Key Takeaways

- Sanitation between cuts is the single biggest factor in clone success.
- Every batch must be tagged and entered into tracking the same day it is created.
- Never propagate from a plant showing pest, mold, or virus symptoms.

*Regulatory note: tagging and immature-plant batch limits vary by state. Always follow your jurisdiction''s current rules.*', 18, ARRAY['propagation','clones','sop','traceability']::text[], true
where not exists (select 1 from public.resources where title = 'Cloning & Propagation SOP');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'sop-manual'), 'Nutrient Mixing & Feeding SOP', 'article', null, 'How to safely mix nutrient solutions, verify EC and pH, and feed plants consistently while logging every batch.', '# Nutrient Mixing & Feeding SOP

Accurate, repeatable feeding keeps the crop healthy and prevents costly nutrient lockout or burn. This SOP standardizes how solutions are mixed, tested, and recorded.

## Purpose & Scope

Applies to all staff preparing and applying nutrient solutions in veg and flower rooms.

## Equipment

- Calibrated EC/PPM meter and pH meter
- pH up/down solutions
- Clean mixing reservoir and stir/recirculation pump
- Measuring containers and PPE (gloves, eye protection)

## Procedure

1. **Start with clean water.** Fill the reservoir with the target volume of filtered or RO water. Record the source water EC and pH.
2. **Add nutrients in order.** Follow the manufacturer feed chart and add each component separately, allowing the solution to mix between additions. Adding concentrates together can cause precipitation ("lockout").
3. **Check EC/PPM.** Measure against the recipe target for the current growth stage. Adjust with water or nutrients as needed.
4. **Adjust pH last.** Target 5.8-6.2 for most hydroponic/coco systems and 6.2-6.8 for soil. Add pH adjuster slowly and re-measure.
5. **Feed.** Apply per the room schedule. For drain-to-waste, aim for 10-20% runoff and check runoff EC/pH to monitor root-zone health.
6. **Log the batch.** Record date, recipe, final EC, final pH, volume, and which rooms/tables received the solution.

## Calibration & Maintenance

- Calibrate meters at least weekly with fresh standard solutions.
- Store pH probes in storage solution, never dry water.
- Rinse the reservoir between recipe changes to avoid residue buildup.

## Key Takeaways

- Add concentrates one at a time; never combine them undiluted.
- pH is adjusted only after EC is correct.
- Every mix gets logged so problems can be traced back to a specific batch.

*Note: nutrient products and feed schedules vary by cultivar and system. Follow your facility''s approved recipe sheet.*', 16, ARRAY['nutrients','feeding','ec','ph','sop']::text[], true
where not exists (select 1 from public.resources where title = 'Nutrient Mixing & Feeding SOP');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'sop-manual'), 'Integrated Pest Management (IPM) SOP', 'article', null, 'A prevention-first IPM program: scouting, thresholds, biological controls, and compliant pesticide use with full documentation.', '# Integrated Pest Management (IPM) SOP

IPM protects the crop while keeping inputs compliant and minimal. The strategy is prevention first, monitoring always, and intervention only when thresholds are crossed.

## Purpose & Scope

Applies to all cultivation staff. IPM is a shared responsibility every person in the facility supports.

## The IPM Hierarchy

1. **Cultural controls** - Sanitation, airflow, proper spacing, and removing plant debris remove the conditions pests need.
2. **Physical controls** - Sticky cards, screens, and exclusion (foot baths, dedicated PPE) keep pests out.
3. **Biological controls** - Beneficial insects (predatory mites, etc.) suppress populations naturally.
4. **Chemical controls** - Only state-approved products, applied per label, as a last resort.

## Scouting Procedure

1. Inspect plants on a fixed schedule (at least twice weekly). Check undersides of leaves and new growth.
2. Place and date yellow/blue sticky cards throughout each room; count and log captures.
3. Identify the pest before acting. Record location, pest, and severity.
4. Compare against action thresholds. Treat only when the threshold is exceeded.

## Treatment & Documentation

- Use only pesticides approved for cannabis in your state and listed on your facility''s approved-products list.
- Read and follow the full product label, including PPE, re-entry intervals (REI), and pre-harvest intervals (PHI).
- Log every application: product, EPA reg number, rate, area treated, date/time, applicator, and REI.
- Post re-entry signage and respect the REI before anyone returns to the treated area.

## Key Takeaways

- Prevention and scouting prevent most outbreaks before they start.
- Never apply a product not on the approved list, and always follow the label.
- Pesticide application records are commonly reviewed during audits; document every spray.

*Note: approved-pesticide lists and application rules differ by state. Confirm current requirements before any treatment.*', 20, ARRAY['ipm','pest-management','scouting','pesticides','sop']::text[], true
where not exists (select 1 from public.resources where title = 'Integrated Pest Management (IPM) SOP');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'sop-manual'), 'Harvest & Drying SOP', 'article', null, 'Procedures for harvesting plants, recording wet weights, and managing the dry room environment for quality and compliance.', '# Harvest & Drying SOP

A clean, documented harvest protects both product quality and inventory accuracy. This SOP covers cutting down, weighing, and the controlled dry.

## Purpose & Scope

Applies to harvest crews and dry-room staff.

## Pre-Harvest Checklist

- Confirm the harvest batch ID and plant tags in the tracking system.
- Stage sanitized totes, trays, and a calibrated scale.
- Confirm the dry room is clean and within target environment.

## Harvest Procedure

1. **Verify plant tags.** Match each plant to its tag before cutting. Do not commingle plants from different batches.
2. **Cut down.** Remove plants and either whole-hang or break into manageable sections per facility method.
3. **Record wet weight.** Weigh harvested material on a calibrated, state-recognized scale and record the wet weight against the batch in the seed-to-sale system the same day.
4. **Move to dry room.** Transport material in labeled containers; keep batch separation intact.

## Dry Room Environment

- Target roughly 60F and 60% relative humidity (the classic "60/60" starting point), adjusted to your facility''s process.
- Maintain gentle, indirect airflow no air blowing directly on flower.
- Keep the room dark to preserve terpenes and cannabinoids.
- Dry typically takes 7-14 days; stems should snap rather than bend when ready.

## Documentation

- Log wet weight at harvest and dry weight at the end of drying.
- Note environmental readings daily.
- Reconcile any material removed for testing or destroyed against the batch.

## Key Takeaways

- Keep batches separated at every step to preserve traceability.
- Record wet weight on a compliant scale the day of harvest.
- Slow, dark, well-ventilated drying protects quality.

*Note: scale certification and weight-reporting timelines vary by state.*', 17, ARRAY['harvest','drying','wet-weight','sop']::text[], true
where not exists (select 1 from public.resources where title = 'Harvest & Drying SOP');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'sop-manual'), 'Trimming & Post-Harvest Handling SOP', 'article', null, 'Standardized trimming workflow, station sanitation, and accurate tracking of trim, waste, and finished flower weights.', '# Trimming & Post-Harvest Handling SOP

Trimming turns dried material into finished, saleable flower. Consistency and cleanliness here directly affect quality grades and inventory accuracy.

## Purpose & Scope

Applies to all trim-room staff, whether hand-trimming or machine-trimming.

## Station Setup

- Sanitize scissors, trays, and surfaces before each shift.
- Wear hairnets, clean gloves, and station-dedicated aprons.
- Label collection bins clearly: finished flower, trim/shake, and waste.

## Procedure

1. **Confirm the batch.** Pull only one batch to a station at a time to prevent commingling.
2. **Trim.** Remove fan and sugar leaves to the facility''s spec. Keep finished flower handling gentle to preserve trichomes.
3. **Separate streams.** Place finished flower, usable trim, and non-usable waste into their labeled bins.
4. **Weigh and record.** Record finished flower weight, trim weight, and waste weight against the batch. Totals should reconcile against the batch''s dry weight, accounting for documented waste.
5. **Clean down.** Sanitize the station and tools between batches.

## Quality Notes

- Keep blades clean; resin buildup tears flower and reduces grade.
- Handle by the stem, not the bud, to protect trichomes.
- Cull moldy or damaged material immediately and log it as waste.

## Key Takeaways

- One batch per station at a time avoids commingling and inventory errors.
- Finished flower, trim, and waste are weighed and tracked separately.
- Weights should reconcile to the batch''s dry weight.', 14, ARRAY['trimming','post-harvest','reconciliation','sop']::text[], true
where not exists (select 1 from public.resources where title = 'Trimming & Post-Harvest Handling SOP');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'sop-manual'), 'Sanitation & Facility Hygiene SOP', 'article', null, 'Cleaning schedules, approved sanitizers, and hygiene practices that prevent contamination across grow rooms and shared areas.', '# Sanitation & Facility Hygiene SOP

Sanitation is the backbone of pest prevention, product safety, and audit readiness. A clean facility is also a compliant facility.

## Purpose & Scope

Applies to all staff. Everyone is responsible for keeping work areas clean.

## Personal Hygiene

- Wash hands on entry, after breaks, and between tasks.
- Wear clean, room-appropriate clothing, hairnets, and gloves.
- No eating, drinking, or smoking in cultivation or processing areas.

## Cleaning Schedule

- **Daily:** Wipe surfaces and tools, sweep floors, empty waste bins, refill foot baths.
- **Weekly:** Deep-clean drains, sanitize totes/trays, wipe down equipment.
- **Between cycles:** Full room turnover - remove all plant debris, scrub surfaces, sanitize, and let the room dry before re-stocking.

## Approved Sanitizers

- Use only facility-approved cleaning and sanitizing agents and follow the label dilution and contact time.
- Keep an SDS on file for every chemical used.
- Never mix cleaning chemicals (for example, bleach and ammonia create toxic gas).

## Cross-Contamination Controls

- Use color-coded or room-dedicated tools where possible.
- Move through the facility clean-to-dirty (veg before flower, healthy before quarantine).
- Maintain and date foot baths at room entries.

## Key Takeaways

- A documented cleaning schedule prevents most pest and mold problems.
- Only approved sanitizers, used per label, with SDS on file.
- Clean-to-dirty workflow stops contamination from spreading.', 13, ARRAY['sanitation','hygiene','cleaning','sop']::text[], true
where not exists (select 1 from public.resources where title = 'Sanitation & Facility Hygiene SOP');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'sop-manual'), 'Waste Disposal & Destruction Log SOP', 'article', null, 'How to render cannabis waste unusable, document destruction, and maintain a compliant, auditable waste log.', '# Waste Disposal & Destruction Log SOP

Cannabis waste is one of the most heavily scrutinized areas in any audit. This SOP standardizes how waste is rendered unusable and documented.

## Purpose & Scope

Applies to anyone generating or disposing of cannabis plant material or product waste.

## What Counts as Waste

- Culled plants, leaves, stems, and root balls
- Failed or expired product
- Material removed during trimming that is not usable

## Rendering Waste Unusable

Most jurisdictions require cannabis waste be made "unusable" before disposal, typically by mixing it with a non-consumable material (such as soil, sand, or other approved filler) so the resulting mixture is at least 50% non-cannabis. Confirm your state''s exact ratio and approved mixing materials.

## Procedure

1. **Weigh the waste.** Record the weight against the source batch before disposal.
2. **Render unusable.** Grind/mix with approved material to the required ratio.
3. **Witness (if required).** Some states require a second employee or video to witness destruction.
4. **Log it.** Record date/time, weight, source batch, method, materials used, employees present, and final disposition.
5. **Update tracking.** Record the destruction in the seed-to-sale system so inventory reconciles.
6. **Quarantine when needed.** Some states require waste be held for a set period (e.g., 72 hours) before final disposal confirm local rules.

## Key Takeaways

- Waste must be rendered unusable before it leaves the facility.
- Every disposal is weighed, witnessed if required, and logged.
- Tracking-system entries must reconcile with the physical waste removed.

*Note: required ratios, hold periods, and witnessing rules vary significantly by state. Follow your jurisdiction''s regulations exactly.*', 15, ARRAY['waste','destruction-log','compliance','sop']::text[], true
where not exists (select 1 from public.resources where title = 'Waste Disposal & Destruction Log SOP');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'sop-manual'), 'Batch Tagging & Plant Identification SOP', 'article', null, 'How to assign, attach, and maintain plant and package tags so every plant is traceable from clone to sale.', '# Batch Tagging & Plant Identification SOP

Traceability is the core promise of a regulated market. Every plant and package must carry an accurate, scannable tag tied to the tracking system.

## Purpose & Scope

Applies to all staff who create, move, or process plants and packages.

## Tag Types

- **Immature/plant batch tags** identify a group of clones or seedlings.
- **Plant tags** identify individual plants once they reach the regulated size/stage.
- **Package tags** identify harvested lots, products, and waste.

## Procedure

1. **Generate the tag** in the seed-to-sale system before applying it; never use a tag that is not recorded.
2. **Attach securely.** Affix plant tags so they stay readable and don''t fall off (commonly looped on a lower branch or stake).
3. **Match the strain and source.** Confirm strain, source, and batch match the system entry.
4. **Move with the plant.** When plants change rooms or phases, record the movement so the tag''s location is always current.
5. **Replace damaged tags.** If a tag is lost or unreadable, follow your facility''s replacement procedure and document the change.

## Common Mistakes

- Tagging a plant without first recording it in the system.
- Letting tags fall off or become illegible.
- Commingling batches so a single tag no longer represents one lineage.

## Key Takeaways

- A tag only counts when it exists in the tracking system and is physically attached.
- Tags follow the plant through every room and phase change.
- Damaged or lost tags must be replaced and documented promptly.

*Note: tagging triggers (plant size/stage) and tag formats vary by state tracking system.*', 12, ARRAY['tagging','traceability','plant-id','sop']::text[], true
where not exists (select 1 from public.resources where title = 'Batch Tagging & Plant Identification SOP');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'dutchie'), 'Understanding Seed-to-Sale Tracking & METRC Integration', 'article', null, 'Core concepts of seed-to-sale tracking and how a POS/cultivation platform like Dutchie syncs with state systems such as METRC.', '# Understanding Seed-to-Sale Tracking & METRC Integration

Seed-to-sale tracking follows cannabis from an immature plant all the way to the final sale or destruction. Understanding how your software talks to the state system is essential to staying compliant.

## What "Seed-to-Sale" Means

Every regulated unit of cannabis - a plant, a harvest lot, a package - carries a unique ID. As it moves, is processed, transferred, or destroyed, the system records each event. This creates an unbroken chain that regulators can audit at any time.

## The Role of the State Tracking System

Many states use a centralized track-and-trace system (METRC is the most common). The state system is the official system of record. Your operational software (such as Dutchie) is where staff do daily work, and it syncs that activity up to the state system.

## How Integration Works (Conceptually)

1. **Tags originate from the state.** RFID/plant and package tags are issued by the state system.
2. **Daily work happens in the platform.** Staff record clone creation, movements, harvests, and packaging in Dutchie''s cultivation tools.
3. **Data syncs to the state.** The integration pushes those events to METRC so both systems agree.
4. **Reconciliation matters.** If the platform and the state system disagree, that discrepancy is a compliance risk and must be resolved.

## Why This Matters for Staff

- An entry made incorrectly in the platform can create a mismatch with the state.
- Timeliness counts - many events must be recorded within a defined window.
- Accurate data entry is a compliance task, not just bookkeeping.

## Key Takeaways

- The state system (often METRC) is the official record; your platform syncs to it.
- Every plant and package has a unique tracked ID.
- Accurate, timely data entry keeps both systems reconciled and audit-ready.

*Note: which state system applies and the reporting deadlines depend on your jurisdiction.*', 14, ARRAY['seed-to-sale','metrc','dutchie','integration']::text[], true
where not exists (select 1 from public.resources where title = 'Understanding Seed-to-Sale Tracking & METRC Integration');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'dutchie'), 'Dutchie Help Center & Knowledge Base', 'link', 'https://support.dutchie.com/', 'The official Dutchie support site with how-to articles for POS, inventory, and back-of-house workflows.', '# Dutchie Help Center

The Dutchie support site is the authoritative source for step-by-step product help. Use it whenever a workflow in the platform is unclear or a feature has changed.

## What to Focus On

- **Search before asking.** Most common questions (logging in, inventory adjustments, printing labels) have existing articles.
- **Inventory and back-of-house topics** are the most relevant to cultivation staff who reconcile counts and record movements.
- **Compliance/integration articles** explain how Dutchie communicates with state tracking systems.

## How to Use It

1. Identify the exact task you are trying to complete.
2. Search for that task by name.
3. Follow the documented steps and confirm the result in the platform.
4. If the help center and your facility SOP differ, follow your facility SOP and flag the difference to a supervisor.

If you reach this page and the content has moved, navigate from the main Dutchie site to its current support/help section.', 10, ARRAY['dutchie','support','reference']::text[], true
where not exists (select 1 from public.resources where title = 'Dutchie Help Center & Knowledge Base');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'dutchie'), 'Inventory Reconciliation Fundamentals', 'article', null, 'Why physical counts must match system counts, how to perform a reconciliation, and how to handle and document discrepancies.', '# Inventory Reconciliation Fundamentals

Reconciliation is the routine of confirming that what is physically on hand matches what the system says. In regulated cannabis, an unexplained discrepancy is a serious compliance issue.

## Why It Matters

The state tracking system expects your physical inventory to match your reported inventory. Differences can signal data-entry errors, mislabeled product, theft, or unrecorded waste - all of which regulators take seriously.

## How to Reconcile

1. **Pick the scope.** A package, a room, or the whole facility, on a defined schedule.
2. **Pull the system count.** Generate the current on-hand report from the platform.
3. **Count physically.** Weigh or count the actual product on a calibrated, compliant scale.
4. **Compare.** Note any variance between physical and system counts.
5. **Investigate variances.** Look for unrecorded waste, mis-keyed weights, untagged movements, or moisture-loss differences.
6. **Correct and document.** Make the adjustment with a reason code and supporting notes, and ensure the change syncs to the state system.

## Reducing Discrepancies

- Record movements and waste in real time, not at the end of the day.
- Use calibrated scales and consistent units.
- Keep one batch per workstation to avoid commingling.

## Key Takeaways

- Physical counts must match system counts; variances must be explained.
- Reconcile on a regular schedule, not just before audits.
- Every adjustment needs a reason and documentation.

*Note: required reconciliation frequency and acceptable variance differ by state.*', 16, ARRAY['inventory','reconciliation','compliance','dutchie']::text[], true
where not exists (select 1 from public.resources where title = 'Inventory Reconciliation Fundamentals');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'dutchie'), 'Recording Plant Movements & Phase Changes', 'article', null, 'How to correctly log clones, vegetative/flowering phase changes, room transfers, and harvests so tracking stays accurate.', '# Recording Plant Movements & Phase Changes

Plants move constantly - rooms change, phases advance, and lots get harvested. Each of these is a tracked event that must be recorded promptly and accurately.

## Common Tracked Events

- **Creation:** new clones or seedlings entered as an immature batch.
- **Phase change:** moving from immature to vegetative, and vegetative to flowering.
- **Location/room change:** transferring plants between rooms or tables.
- **Harvest:** converting plants into a harvest lot and recording wet weight.
- **Destruction:** culling and recording waste.

## Procedure

1. **Confirm the tags.** Match the plants to their tags before recording anything.
2. **Select the correct action** in the platform (move, change phase, harvest, etc.).
3. **Enter accurate details:** quantity, destination room, date/time, and weights where required.
4. **Record promptly.** Many events have reporting deadlines; record the same day at minimum.
5. **Verify the sync.** Confirm the event appears as expected and reconciles with the state system.

## Common Errors

- Recording a move after plants have already physically moved (location mismatch).
- Selecting the wrong batch or room from a dropdown.
- Forgetting to record a phase change, which can throw off plant counts and limits.

## Key Takeaways

- Every physical movement of a plant is a recordable event.
- Record events promptly and verify they synced correctly.
- Double-check batch and room selections to avoid mismatches.', 12, ARRAY['plant-movement','phase-change','tracking','dutchie']::text[], true
where not exists (select 1 from public.resources where title = 'Recording Plant Movements & Phase Changes');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'audit-compliance'), 'Preparing for and Handling a State Inspection', 'article', null, 'How to conduct yourself during an announced or surprise regulatory inspection, what inspectors typically review, and who to involve.', '# Preparing for and Handling a State Inspection

Regulatory inspections can be scheduled or unannounced. Calm, professional, and well-documented operations make inspections routine rather than stressful.

## Before the Inspector Arrives

- Keep the facility audit-ready every day: clean rooms, accurate logs, tagged plants, and reconciled inventory.
- Know where key documents live: licenses, SOPs, training records, waste logs, pesticide logs, and visitor logs.
- Make sure staff know the chain of command for inspections.

## When an Inspector Arrives

1. **Verify identity.** Politely confirm the inspector''s credentials and agency.
2. **Notify management immediately.** A designated compliance contact should accompany the inspector.
3. **Be cooperative and honest.** Answer questions truthfully and within your role. If you don''t know, say so and refer to the compliance contact.
4. **Don''t guess or speculate.** Provide facts and records, not assumptions.
5. **Accompany, observe, and take notes.** Record what areas were reviewed and what was requested.

## What Inspectors Commonly Review

- Plant tagging and counts versus the tracking system
- Inventory reconciliation and waste/destruction logs
- Pesticide application records
- Security (cameras, access control) and visitor logs
- Label and packaging compliance
- SOPs and employee training records

## After the Inspection

- Document findings and any corrective actions requested.
- Address deficiencies promptly and keep proof of correction.

## Key Takeaways

- Daily audit-readiness makes inspections uneventful.
- Verify credentials, notify the compliance contact, and stay cooperative and factual.
- Document the inspection and follow through on corrective actions.

*Note: inspector authority and notice requirements vary by state.*', 18, ARRAY['inspection','audit','compliance','recordkeeping']::text[], true
where not exists (select 1 from public.resources where title = 'Preparing for and Handling a State Inspection');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'audit-compliance'), 'Recordkeeping Requirements & Document Retention', 'article', null, 'The categories of records cannabis cultivators must keep, why they matter, and good habits for retention and organization.', '# Recordkeeping Requirements & Document Retention

In a regulated market, if it isn''t documented, it didn''t happen. Strong recordkeeping is the difference between a clean audit and a violation.

## Core Record Categories

- **Cultivation records:** propagation, feeding, IPM/pesticide applications, harvest weights.
- **Inventory records:** counts, reconciliations, adjustments, and transfers.
- **Waste/destruction logs:** weights, methods, witnesses, and disposition.
- **Personnel records:** training, certifications, and access permissions.
- **Security records:** camera retention, access logs, and visitor logs.
- **Compliance documents:** licenses, SOPs, and SDS files.

## Good Habits

1. **Record in real time.** Backfilled logs invite errors and look suspicious in an audit.
2. **Be specific.** Include date, time, employee, weights, and reason codes.
3. **Keep it legible and organized.** Use consistent formats and clear file structures.
4. **Back up digital records** and protect access.
5. **Retain for the required period.** Many states require records be kept for multiple years; confirm your local requirement.

## Why It Matters

Records are how you prove inventory reconciles, pesticides were applied legally, waste was destroyed properly, and staff were trained. Missing or sloppy records are among the most common audit findings.

## Key Takeaways

- Document everything in real time, with specifics.
- Organize records so any document can be produced quickly.
- Retain records for the full required period (varies by state).

*Note: retention periods and required record types differ by jurisdiction.*', 15, ARRAY['recordkeeping','retention','audit','compliance']::text[], true
where not exists (select 1 from public.resources where title = 'Recordkeeping Requirements & Document Retention');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'audit-compliance'), 'Chain of Custody & Label Compliance', 'article', null, 'Maintaining an unbroken chain of custody and ensuring labels carry the required, accurate information at every stage.', '# Chain of Custody & Label Compliance

Chain of custody and accurate labeling together prove that product is exactly what the records say, handled only by authorized people, every step of the way.

## Chain of Custody

Chain of custody is the documented trail of who handled a product, when, and what happened to it. An unbroken chain is essential during transfers, testing, and audits.

### Best Practices

- Record every transfer of custody with date, time, and the people involved.
- Use tags and manifests so product is always identifiable.
- Limit handling to authorized, trained staff.
- Never leave regulated product unattended outside a secured area.

## Label Compliance

Labels carry the information regulators and consumers rely on. Requirements vary by state, but labels commonly must include:

- Product identity and net weight/quantity
- Batch/lot or package identifier
- Cannabinoid content and test results
- Required warning statements and symbols
- Licensee identifiers

### Best Practices

- Verify label data against the batch record before applying.
- Confirm test results on the label match the certificate of analysis.
- Reject illegible, damaged, or incorrect labels.

## Key Takeaways

- Chain of custody is a documented, unbroken trail of authorized handling.
- Labels must be accurate, complete, and match the underlying records.
- Verify, don''t assume - check label data against the batch and COA.

*Note: specific label fields, warning language, and symbols are set by each state.*', 14, ARRAY['chain-of-custody','labeling','coa','compliance']::text[], true
where not exists (select 1 from public.resources where title = 'Chain of Custody & Label Compliance');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'audit-compliance'), 'Common Compliance Violations & How to Avoid Them', 'article', null, 'A practical rundown of the violations cultivators most often incur and the everyday habits that prevent them.', '# Common Compliance Violations & How to Avoid Them

Most violations come from preventable, everyday lapses rather than intentional wrongdoing. Knowing the usual culprits helps everyone stay ahead of them.

## Frequent Violation Areas

1. **Inventory discrepancies.** Physical counts that don''t match the tracking system. *Prevent it:* record movements and waste in real time and reconcile regularly.
2. **Tagging problems.** Untagged plants, missing tags, or untracked tags. *Prevent it:* tag in the system first, attach securely, replace damaged tags promptly.
3. **Waste documentation gaps.** Waste not rendered unusable or not logged. *Prevent it:* follow the waste SOP and record every disposal.
4. **Pesticide misuse.** Off-label or unapproved products, or missing application logs. *Prevent it:* use only approved products per label and log every application.
5. **Security and visitor lapses.** Propped doors, unlogged visitors, or camera gaps. *Prevent it:* keep access controlled and visitor logs current.
6. **Label errors.** Inaccurate or incomplete labels. *Prevent it:* verify against the batch record and COA before applying.

## The Common Thread

Nearly every violation traces back to either incomplete documentation or delayed data entry. Real-time, accurate recordkeeping is the single best defense.

## Key Takeaways

- The most common violations are inventory, tagging, waste, pesticide, security, and labeling issues.
- Real-time documentation prevents the majority of them.
- When unsure, stop and ask a supervisor rather than guessing.

*Note: specific violations and penalties vary by state regulatory framework.*', 13, ARRAY['violations','compliance','best-practices','audit']::text[], true
where not exists (select 1 from public.resources where title = 'Common Compliance Violations & How to Avoid Them');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'audit-compliance'), 'Visitor Management & Facility Access Control', 'article', null, 'How to log visitors, control access to limited-access areas, and keep security records that satisfy regulators.', '# Visitor Management & Facility Access Control

Licensed facilities are limited-access environments. Controlling who enters - and documenting it - is both a security and a compliance requirement.

## Access Principles

- Only authorized, badged employees enter limited-access areas.
- Visitors must be logged, badged, and escorted at all times.
- Doors to secured areas stay closed and locked; never prop them open.

## Visitor Log Procedure

1. **Verify identity** and the reason for the visit.
2. **Record the visit:** name, company, purpose, escort, and time in/out.
3. **Issue a visitor badge** that clearly distinguishes visitors from staff.
4. **Assign an escort.** Visitors are never left alone in regulated areas.
5. **Sign out and collect the badge** when the visit ends.

## Security Records

- Maintain access logs and ensure camera coverage of required areas.
- Confirm camera retention meets your state''s minimum.
- Report and document any security incidents promptly.

## Key Takeaways

- Limited-access areas are for authorized, badged staff only.
- Every visitor is verified, logged, badged, and escorted.
- Keep access and camera records complete and within retention rules.

*Note: visitor rules, badge requirements, and camera retention periods vary by state.*', 11, ARRAY['visitor-log','access-control','security','compliance']::text[], true
where not exists (select 1 from public.resources where title = 'Visitor Management & Facility Access Control');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'cultivation'), 'Mastering VPD: Temperature & Humidity Control', 'article', null, 'What vapor pressure deficit (VPD) is, why it matters more than temperature or humidity alone, and how to dial it in by growth stage.', '# Mastering VPD: Temperature & Humidity Control

Vapor pressure deficit (VPD) describes the drying power of the air around the plant. It combines temperature and humidity into a single value that predicts how fast plants transpire - making it a better target than temperature or humidity alone.

## Why VPD Matters

Transpiration drives nutrient uptake and cooling. If VPD is too low (humid), plants barely transpire, slowing growth and inviting mold. If VPD is too high (dry/hot), plants close their stomata to conserve water, stalling growth and stressing the crop.

## General VPD Targets by Stage

- **Clones/seedlings:** low VPD, roughly 0.4-0.8 kPa (high humidity, gentle transpiration).
- **Vegetative:** moderate VPD, roughly 0.8-1.2 kPa.
- **Flowering:** higher VPD, roughly 1.2-1.6 kPa (drier air to limit bud mold).

These are starting points; the ideal range depends on cultivar and your facility.

## How to Manage It

1. **Measure accurately.** Use calibrated temp/RH sensors at canopy height.
2. **Account for leaf temperature.** Leaf surface is often a few degrees cooler than air; precise growers adjust for this.
3. **Adjust climate equipment** - HVAC, dehumidifiers, humidifiers, and airflow - to hold the target range.
4. **Avoid swings.** Stable conditions matter more than chasing a perfect single number.

## Key Takeaways

- VPD blends temperature and humidity into one actionable target.
- Lower VPD for young plants; raise it through veg into flower.
- Stable, canopy-level conditions beat reacting to fluctuations.', 16, ARRAY['vpd','environment','humidity','temperature','cultivation']::text[], true
where not exists (select 1 from public.resources where title = 'Mastering VPD: Temperature & Humidity Control');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'cultivation'), 'Lighting Fundamentals: PPFD, DLI & Photoperiod', 'article', null, 'Core lighting concepts - PPFD, DLI, and photoperiod - and how to apply them across vegetative and flowering stages.', '# Lighting Fundamentals: PPFD, DLI & Photoperiod

Light is the engine of photosynthesis. Understanding a few key metrics helps you light the crop for healthy growth without wasting energy or burning plants.

## Key Terms

- **PPFD (Photosynthetic Photon Flux Density):** the amount of usable light hitting the canopy, measured in micromoles per square meter per second.
- **DLI (Daily Light Integral):** the total light delivered over a full day - PPFD combined with hours of light.
- **Photoperiod:** the length of the light cycle, which signals the plant to stay vegetative or begin flowering.

## Applying It by Stage

- **Clones/seedlings:** low intensity to avoid stress.
- **Vegetative:** moderate intensity on a long photoperiod (commonly 18 hours light / 6 dark) to drive structural growth.
- **Flowering:** higher intensity on a 12/12 photoperiod to trigger and fuel flower development.

Keep increases gradual; plants acclimate to light and can bleach if intensity jumps too fast.

## Practical Tips

1. Measure PPFD at canopy level, not at the fixture.
2. Maintain consistent light cycles - inconsistent dark periods can stress flowering plants and cause issues like hermaphroditism.
3. Keep fixtures clean and at the manufacturer''s recommended height.
4. Watch for light burn (bleached or yellowing top colas) and adjust intensity or height.

## Key Takeaways

- PPFD is intensity at the canopy; DLI is the daily total.
- Photoperiod controls the veg-to-flower transition; keep dark periods uninterrupted.
- Increase intensity gradually and measure at canopy height.', 15, ARRAY['lighting','ppfd','dli','photoperiod','cultivation']::text[], true
where not exists (select 1 from public.resources where title = 'Lighting Fundamentals: PPFD, DLI & Photoperiod');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'cultivation'), 'Drying & Curing for Quality', 'article', null, 'How controlled drying and curing preserve potency, aroma, and smoothness, and how to avoid mold and harshness.', '# Drying & Curing for Quality

Drying and curing are where good flower becomes great - or where a great harvest gets ruined. Patience and environmental control are everything.

## Drying

The goal is to remove most moisture slowly and evenly while preserving terpenes and cannabinoids.

- **Environment:** a common starting point is around 60F and 60% relative humidity in a dark room with gentle, indirect airflow.
- **Time:** typically 7-14 days. Stems should snap rather than bend when drying is complete.
- **Too fast** (hot/dry) traps chlorophyll and creates a harsh, hay-like smoke. **Too slow** (cool/humid) invites mold.

## Curing

Curing continues to equalize moisture and break down chlorophyll, improving flavor and smoothness.

1. Place dried flower in sealed containers filled to roughly 75%.
2. "Burp" containers - open them periodically (more often early on) to release moisture and exchange air.
3. Target around 58-62% relative humidity inside the container; hygrometers or two-way humidity packs help.
4. Cure for at least 2-4 weeks; many growers go longer for premium results.

## Watching for Problems

- Ammonia smell on opening means too much moisture - leave containers open longer.
- Any visible mold means the affected material must be removed and logged as waste.

## Key Takeaways

- Dry slowly in a cool, dark, gently ventilated space.
- Cure in sealed containers with regular burping to refine flavor and smoothness.
- Monitor humidity and smell; act immediately on signs of mold.', 14, ARRAY['drying','curing','quality','terpenes','cultivation']::text[], true
where not exists (select 1 from public.resources where title = 'Drying & Curing for Quality');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'cultivation'), 'Responsible Genetics & Mother Plant Handling', 'article', null, 'Keeping cultivars true-to-type by maintaining healthy mother plants, clean records, and disciplined selection.', '# Responsible Genetics & Mother Plant Handling

A cultivar is only as good as the mothers it comes from. Disciplined genetics handling keeps your strains consistent, healthy, and accurately labeled.

## Mother Plant Health

- Keep mothers in a dedicated, clean vegetative space.
- Maintain steady environment and feeding to keep growth vigorous.
- Scout mothers especially closely - a pest or virus in a mother spreads to every clone taken from it.

## Accurate Identification

- Label every mother with its verified strain name and source.
- Keep records of where each genetic came from and when.
- Never relabel or guess a strain name; mislabeling misleads customers and can be a compliance issue.

## Avoiding Genetic Decline

- Rotate and refresh mothers over time; very old mothers can lose vigor.
- Take clones only from healthy, mature growth.
- Quarantine and test new genetics before introducing them to the main facility.

## Preventing Contamination

- Sanitize tools between plants when taking cuttings.
- Keep new or unverified genetics separated until cleared.
- Watch for hop latent viroid and similar issues that quietly reduce yield and quality; test if decline is suspected.

## Key Takeaways

- Healthy, well-monitored mothers are the source of every good clone.
- Label and document genetics accurately - never guess a strain name.
- Quarantine new genetics and refresh mothers to avoid decline.', 13, ARRAY['genetics','mother-plants','cultivars','cultivation']::text[], true
where not exists (select 1 from public.resources where title = 'Responsible Genetics & Mother Plant Handling');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'safety'), 'Personal Protective Equipment (PPE) Essentials', 'article', null, 'When and how to use gloves, eye protection, respirators, and other PPE for common cultivation tasks.', '# Personal Protective Equipment (PPE) Essentials

PPE is the last line of defense between you and a hazard. Knowing what to wear, and when, protects you and keeps the product clean.

## Common PPE by Task

- **General handling/trimming:** gloves and, where appropriate, hairnets and aprons (also protects the product).
- **Nutrient/chemical mixing:** chemical-resistant gloves and eye protection.
- **Pesticide application:** the exact PPE listed on the product label - often gloves, eye protection, coveralls, and a respirator.
- **Dusty tasks or mold exposure:** appropriate respiratory protection.

## Using PPE Correctly

1. **Inspect before use.** Don''t use torn gloves, cracked goggles, or expired respirator cartridges.
2. **Fit matters.** Respirators only work when properly fitted and sealed; eye protection should fully cover.
3. **Don and doff properly.** Remove contaminated PPE without touching skin, and wash hands afterward.
4. **Follow the label.** For any pesticide, the label PPE is the legal minimum.
5. **Store clean.** Keep reusable PPE clean and in good condition.

## Key Takeaways

- Match PPE to the task; pesticide labels set the legal minimum.
- Inspect PPE before every use and ensure proper fit.
- Remove PPE carefully and wash hands to avoid self-contamination.

*Note: pesticide PPE requirements are set by the product label and applicable worker-protection rules.*', 12, ARRAY['ppe','safety','protective-equipment']::text[], true
where not exists (select 1 from public.resources where title = 'Personal Protective Equipment (PPE) Essentials');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'safety'), 'Chemical Handling & Safety Data Sheets (SDS)', 'article', null, 'How to read an SDS, store chemicals safely, and avoid dangerous mixing or exposure in the grow.', '# Chemical Handling & Safety Data Sheets (SDS)

Cultivation uses nutrients, pH adjusters, sanitizers, and pesticides - all chemicals that demand respect. The SDS is your guide to handling each one safely.

## What Is an SDS?

A Safety Data Sheet is a standardized document for every hazardous chemical. It uses a consistent 16-section format covering hazards, handling, storage, first aid, and spill response. An SDS must be readily accessible for every chemical on site.

## Key SDS Sections to Know

- **Hazards identification** - what the chemical can do to you.
- **First-aid measures** - what to do on exposure.
- **Handling and storage** - how to use and store it safely.
- **Accidental release** - how to clean up spills.
- **PPE/exposure controls** - what protection to wear.

## Safe Handling Practices

1. **Read the label and SDS before use.**
2. **Never mix chemicals** unless explicitly directed - some combinations (e.g., bleach + ammonia) create toxic gases.
3. **Label all containers.** Never store chemicals in unmarked or food containers.
4. **Store properly.** Keep incompatible chemicals separated, lids closed, and corrosives in suitable containment.
5. **Know spill response** and where the spill kit, eyewash, and first-aid supplies are located.

## Key Takeaways

- Every hazardous chemical needs an accessible SDS.
- Read the SDS first; never mix chemicals without direction.
- Label, store, and separate chemicals correctly, and know spill response.

*Note: hazard communication and SDS access requirements are governed by applicable workplace safety regulations.*', 14, ARRAY['chemicals','sds','hazcom','safety']::text[], true
where not exists (select 1 from public.resources where title = 'Chemical Handling & Safety Data Sheets (SDS)');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'safety'), 'CO2 & Electrical Safety in Grow Rooms', 'article', null, 'Recognizing CO2 hazards and following safe electrical practices around high-power lighting and water.', '# CO2 & Electrical Safety in Grow Rooms

Grow rooms combine enriched CO2, high-power electrical loads, and water - a mix that requires real safety discipline.

## CO2 Safety

CO2 is often added to boost growth, but elevated levels are dangerous and CO2 is colorless and odorless.

- **Know the risk.** High CO2 causes headaches, dizziness, and at high levels, unconsciousness or death.
- **Use monitors and alarms.** CO2 sensors with alarms should be installed in enriched rooms.
- **Ventilate before entering** a room that has been running high CO2, and never enter a room with an active CO2 alarm.
- **Secure tanks.** Chain or strap compressed-gas cylinders upright and protect valves.

## Electrical Safety

High-intensity lighting and pumps draw significant power near water.

1. **Keep water and electricity separated.** Route cords away from spills and use drip loops.
2. **Use GFCI protection** in wet areas.
3. **Don''t overload circuits.** Lighting loads should be on appropriately rated, dedicated circuits.
4. **Inspect cords and connections** for damage; remove damaged equipment from service.
5. **Leave electrical work to qualified personnel.** Lock out/tag out equipment before servicing.

## Key Takeaways

- CO2 is invisible and dangerous; rely on monitors/alarms and ventilate before entry.
- Secure compressed-gas cylinders upright.
- Keep water away from power, use GFCIs, avoid overloaded circuits, and leave wiring to professionals.

*Note: specific exposure limits and electrical codes are set by applicable safety and building regulations.*', 13, ARRAY['co2','electrical','safety','grow-room']::text[], true
where not exists (select 1 from public.resources where title = 'CO2 & Electrical Safety in Grow Rooms');

insert into public.resources (category_id, title, type, url, summary, body_markdown, estimated_minutes, tags, is_published)
select (select id from public.categories where slug = 'safety'), 'Emergency Procedures & Incident Response', 'article', null, 'How to respond to fires, medical emergencies, chemical spills, and other incidents, and how to document them.', '# Emergency Procedures & Incident Response

Emergencies are rare but high-stakes. Knowing the plan in advance lets you act quickly and calmly when seconds matter.

## General Principles

- **People first.** Personal safety always comes before product or property.
- **Know your facility plan.** Learn evacuation routes, assembly points, and the location of extinguishers, eyewash stations, first-aid kits, and shut-offs.
- **Call for help.** Know when and how to contact emergency services and management.

## Specific Scenarios

### Fire
Activate the alarm, evacuate via the nearest safe exit, and only use an extinguisher on a small fire if trained and safe to do so. Account for everyone at the assembly point.

### Medical Emergency
Call emergency services, provide first aid only within your training, and stay with the person until help arrives.

### Chemical Spill
Clear the area, refer to the SDS, use the spill kit only if trained, and use eyewash/shower for exposure. Report all spills.

### CO2 Alarm
Do not enter; evacuate the area, ventilate, and notify management before re-entry.

## Documentation

- Report every incident and near-miss to management promptly.
- Complete an incident report with date, time, people involved, and what happened.
- Support any required regulatory notifications.

## Key Takeaways

- People come before product - evacuate and call for help when in doubt.
- Know your routes, shut-offs, and safety stations before an emergency.
- Document every incident and near-miss.

*Note: certain incidents may require notifying regulators; follow your facility''s reporting procedures.*', 13, ARRAY['emergency','incident-response','safety','evacuation']::text[], true
where not exists (select 1 from public.resources where title = 'Emergency Procedures & Incident Response');

