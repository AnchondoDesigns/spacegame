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
