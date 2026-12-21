-- Hardens database constraints and RLS policies against direct PostgREST API abuse
-- and cross-tenant foreign key linking. Safe to re-run on existing databases.

-- 1. Enforce same-owner composite foreign key for brews.coffee_id (matching grinders).
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'coffees_id_user_id_key'
  ) then
    alter table public.coffees
      add constraint coffees_id_user_id_key unique (id, user_id);
  end if;
end $$;

update public.brews b
set coffee_id = null
where coffee_id is not null
  and not exists (
    select 1 from public.coffees c
    where c.id = b.coffee_id and c.user_id = b.user_id
  );

alter table public.brews drop constraint if exists brews_coffee_id_fkey;
alter table public.brews drop constraint if exists brews_coffee_owner_fk;
alter table public.brews add constraint brews_coffee_owner_fk
  foreign key (coffee_id, user_id) references public.coffees (id, user_id)
  on delete set null (coffee_id);

-- Make grinder owner FK deferrable so cascading user deletion from auth.users is order-safe.
alter table public.brews drop constraint if exists brews_grinder_owner_fk;
alter table public.brews add constraint brews_grinder_owner_fk
  foreign key (grinder_id, user_id) references public.grinders (id, user_id)
  deferrable initially immediate;

-- 2. Bound text lengths and numeric ranges on all user-writable columns (NOT VALID avoids
-- failing on legacy rows while strictly enforcing every new INSERT and UPDATE).
alter table public.coffees drop constraint if exists coffees_text_length_check;
alter table public.coffees add constraint coffees_text_length_check check (
  char_length(trim(name)) between 1 and 120
  and (roaster is null or char_length(roaster) <= 120)
  and (origin_country is null or char_length(origin_country) <= 80)
  and (region is null or char_length(region) <= 120)
  and (process is null or char_length(process) <= 60)
  and (roast_level is null or char_length(roast_level) <= 60)
  and (notes is null or char_length(notes) <= 2000)
) not valid;

alter table public.brews drop constraint if exists brews_text_length_check;
alter table public.brews add constraint brews_text_length_check check (
  char_length(trim(method)) between 1 and 40
  and (grind_size is null or char_length(grind_size) <= 40)
  and (grinder_name is null or char_length(grinder_name) <= 100)
  and (flavor_notes is null or char_length(flavor_notes) <= 1000)
  and (comments is null or char_length(comments) <= 2000)
) not valid;

alter table public.brews drop constraint if exists brews_metrics_range_check;
alter table public.brews add constraint brews_metrics_range_check check (
  (dose_g is null or (dose_g > 0 and dose_g <= 1000))
  and (water_g is null or (water_g > 0 and water_g <= 20000))
  and (water_temp_c is null or (water_temp_c >= 0 and water_temp_c <= 120))
  and (total_time_seconds is null or (total_time_seconds >= 0 and total_time_seconds <= 604800))
) not valid;

-- 3. Restrict RLS policies explicitly to `authenticated` and cache `auth.uid()` per statement.
drop policy if exists "coffees are private" on public.coffees;
create policy "coffees are private" on public.coffees
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "brews are private" on public.brews;
create policy "brews are private" on public.brews
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "grinders are private" on public.grinders;
create policy "grinders are private" on public.grinders
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
