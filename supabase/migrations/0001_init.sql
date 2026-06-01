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
