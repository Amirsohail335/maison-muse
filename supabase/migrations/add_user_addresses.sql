create table if not exists public.user_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home' check (label in ('Home', 'Work', 'Other')),
  full_name text not null check (length(trim(full_name)) between 2 and 100),
  email text check (email is null or length(trim(email)) between 3 and 254),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  address_line1 text not null check (length(trim(address_line1)) between 2 and 80),
  address_line2 text check (address_line2 is null or length(trim(address_line2)) <= 80),
  delivery_location text not null,
  city text not null check (length(trim(city)) between 2 and 100),
  state text not null check (length(trim(state)) between 2 and 100),
  pincode text not null check (pincode ~ '^[1-8][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.user_addresses
  add column if not exists delivery_location text;
alter table public.user_addresses
  add column if not exists email text;
alter table public.user_addresses
  drop constraint if exists user_addresses_email_check;
alter table public.user_addresses
  add constraint user_addresses_email_check
  check (email is null or length(trim(email)) between 3 and 254);

alter table public.user_addresses
  drop constraint if exists user_addresses_city_check;
alter table public.user_addresses
  add constraint user_addresses_city_check check (length(trim(city)) between 2 and 100);
alter table public.user_addresses
  drop constraint if exists user_addresses_state_check;
alter table public.user_addresses
  add constraint user_addresses_state_check check (length(trim(state)) between 2 and 100);

update public.user_addresses address
  set delivery_location = (
    select allowed.location
      from public.store_settings settings
      cross join lateral unnest(settings.delivery_locations) with ordinality as allowed(location, position)
      where settings.id = 1
        and trim(split_part(allowed.location, '|', 2)) = address.city
        and trim(split_part(allowed.location, '|', 3)) = address.state
        and trim(split_part(allowed.location, '|', 4)) = address.pincode
      order by allowed.position
      limit 1
  )
  where address.delivery_location is null
    and exists (
      select 1
        from public.store_settings settings
        cross join lateral unnest(settings.delivery_locations) as allowed(location)
        where settings.id = 1
          and trim(split_part(allowed.location, '|', 2)) = address.city
          and trim(split_part(allowed.location, '|', 3)) = address.state
          and trim(split_part(allowed.location, '|', 4)) = address.pincode
    );

create index if not exists user_addresses_user_id_idx
  on public.user_addresses(user_id);

create unique index if not exists user_addresses_one_default_per_user_idx
  on public.user_addresses(user_id)
  where is_default;

alter table public.user_addresses enable row level security;

revoke all on public.user_addresses from anon, public;
grant select, insert, update, delete on public.user_addresses to authenticated;

drop policy if exists "users read own addresses" on public.user_addresses;
create policy "users read own addresses"
  on public.user_addresses for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "users create own addresses" on public.user_addresses;
create policy "users create own addresses"
  on public.user_addresses for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "users update own addresses" on public.user_addresses;
create policy "users update own addresses"
  on public.user_addresses for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "users delete own addresses" on public.user_addresses;
create policy "users delete own addresses"
  on public.user_addresses for delete to authenticated
  using (auth.uid() = user_id);

create or replace function public.handle_default_address()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_locations text[];
  v_parts text[];
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select delivery_locations
    into v_locations
    from public.store_settings
    where id = 1;
  if new.delivery_location is null
     or not coalesce(new.delivery_location = any(v_locations), false) then
    raise exception 'Select an available delivery location';
  end if;

  v_parts := string_to_array(new.delivery_location, '|');
  if cardinality(v_parts) <> 4 then
    raise exception 'The selected delivery location is invalid';
  end if;
  new.city := trim(v_parts[2]);
  new.state := trim(v_parts[3]);
  new.pincode := trim(v_parts[4]);

  if tg_op = 'INSERT' and not exists (
    select 1
      from public.user_addresses
      where user_id = new.user_id
  ) then
    new.is_default := true;
  end if;

  if new.is_default then
    update public.user_addresses
      set is_default = false
      where user_id = new.user_id
        and id <> new.id
        and is_default;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_default_address() from public, anon, authenticated;

drop trigger if exists user_addresses_default_trigger on public.user_addresses;
create trigger user_addresses_default_trigger
  before insert or update on public.user_addresses
  for each row execute function public.handle_default_address();
