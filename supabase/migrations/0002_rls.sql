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
