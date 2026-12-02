begin;
create table if not exists public.gym_duo_profiles (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  profile text not null check (profile in ('Yuran', 'Ali')),
  version integer not null default 1 check (version > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) < 8000000)
);

alter table public.gym_duo_profiles enable row level security;
revoke all on public.gym_duo_profiles from public, anon, authenticated;
grant select, insert on public.gym_duo_profiles to authenticated;
grant update (payload, version) on public.gym_duo_profiles to authenticated;

drop policy if exists duo_select on public.gym_duo_profiles;
create policy duo_select on public.gym_duo_profiles for select to authenticated
  using ((select auth.uid()) = owner_id);
drop policy if exists duo_insert on public.gym_duo_profiles;
create policy duo_insert on public.gym_duo_profiles for insert to authenticated
  with check ((select auth.uid()) = owner_id);
drop policy if exists duo_update on public.gym_duo_profiles;
create policy duo_update on public.gym_duo_profiles for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
commit;
