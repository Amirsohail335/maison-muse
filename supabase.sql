create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin'))
);

create table if not exists public.categories (
  slug text primary key,
  name text not null,
  description text not null default '',
  image text not null
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  category_slug text not null references public.categories(slug),
  price numeric not null check (price > 0),
  discount_price numeric check (discount_price is null or discount_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  images text[] not null default '{}',
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.products drop constraint if exists products_discount_price_check;
alter table public.products add constraint products_discount_price_check check (discount_price is null or (discount_price >= 0 and discount_price < price));

insert into public.categories (slug, name, description, image)
select 'jewellery', 'Jewellery', description, image
from public.categories
where slug = 'jewelry'
on conflict (slug) do update set name = excluded.name;
update public.products set category_slug = 'jewellery' where category_slug = 'jewelry';
delete from public.categories where slug = 'jewelry';
update public.categories set name = 'Jewellery' where slug = 'jewellery';

create table if not exists public.store_settings (
  id integer primary key default 1,
  store_name text not null default 'Mahira & Muse',
  whatsapp_number text not null default '',
  upi_id text not null default '',
  upi_qr_url text not null default '',
  cod_enabled boolean not null default true,
  delivery_charge numeric not null default 79,
  free_delivery_threshold numeric not null default 199,
  low_stock_threshold integer not null default 5,
  delivery_pincodes text[] not null default '{}',
  delivery_locations text[] not null default '{}'
);
alter table public.store_settings
  add column if not exists delivery_pincodes text[] not null default '{}',
  add column if not exists delivery_locations text[] not null default '{}';
insert into public.store_settings (id) values (1) on conflict (id) do nothing;
update public.store_settings
set store_name = 'Mahira & Muse'
where id = 1 and store_name = 'Maison & Muse';

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  customer_name text not null,
  phone text not null,
  email text,
  address text not null,
  payment_method text not null check (payment_method in ('upi','whatsapp','cod')),
  status text not null default 'pending',
  subtotal numeric not null,
  delivery_charge numeric not null,
  total numeric not null,
  payment_screenshot text,
  request_id uuid not null,
  created_at timestamptz not null default now()
);
alter table public.orders add column if not exists request_id uuid;
update public.orders set request_id = gen_random_uuid() where request_id is null;
alter table public.orders alter column request_id set not null;
create unique index if not exists orders_user_request_id_idx on public.orders(user_id, request_id);
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status in ('pending','pending_verification','confirmed','shipped','delivered','cancelled'));

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id),
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric not null
);

create or replace function public.is_admin() returns boolean language sql security definer set search_path=public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

grant select on public.products, public.categories, public.store_settings to anon, authenticated;
grant insert, update, delete on public.products, public.categories to authenticated;
grant update on public.store_settings to authenticated;
grant select on public.profiles, public.orders, public.order_items to authenticated;

drop policy if exists "public categories" on public.categories;
drop policy if exists "public products" on public.products;
drop policy if exists "public settings" on public.store_settings;
drop policy if exists "own profile" on public.profiles;
drop policy if exists "own orders" on public.orders;
drop policy if exists "own order items" on public.order_items;
drop policy if exists "admin categories" on public.categories;
drop policy if exists "admin products" on public.products;
drop policy if exists "admin settings" on public.store_settings;
drop policy if exists "admin orders" on public.orders;
create policy "public categories" on public.categories for select using (true);
create policy "public products" on public.products for select using (active or public.is_admin());
create policy "public settings" on public.store_settings for select using (true);
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own orders" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "own order items" on public.order_items for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid())
);

create policy "admin categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "admin products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "admin settings" on public.store_settings for all using (public.is_admin()) with check (public.is_admin());
create policy "admin orders" on public.orders for update using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets(id,name,public) values ('payment-proofs','payment-proofs',false) on conflict (id) do nothing;
drop policy if exists "customer upload payment proof" on storage.objects;
create policy "customer upload payment proof" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
    and storage.filename(name) ~ '^[0-9a-fA-F-]{36}\.(png|jpg)$'
  );
drop policy if exists "admin read payment proof" on storage.objects;
create policy "admin read payment proof" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and public.is_admin());

drop function if exists public.place_order(text,text,text,text,text,jsonb,uuid,text);
drop function if exists public.place_order(text,text,text,text,text,text,jsonb,uuid,text);
create or replace function public.place_order(
  p_customer_name text, p_phone text, p_email text, p_address text, p_delivery_location text,
  p_payment_method text, p_items jsonb, p_request_id uuid, p_payment_screenshot text default null
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_user uuid := auth.uid(); v_order_id uuid; v_subtotal numeric := 0; v_delivery numeric;
        v_total numeric; v_settings record; v_item record; v_product record; v_existing uuid;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_request_id is null then raise exception 'Invalid checkout request'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text || ':' || p_request_id::text, 0));
  select id into v_existing from public.orders where user_id=v_user and request_id=p_request_id;
  if v_existing is not null then return v_existing; end if;
  if length(trim(p_customer_name)) < 2 or length(trim(p_customer_name)) > 100 then raise exception 'Invalid customer name'; end if;
  if p_phone is null or p_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Invalid phone number'; end if;
  if p_email is not null and p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Invalid email address'; end if;
  if p_address is null or length(trim(p_address)) < 5 or length(trim(p_address)) > 300 then raise exception 'Invalid street address'; end if;
  if p_delivery_location is null or array_length(string_to_array(p_delivery_location, '|'), 1) <> 4
    or p_delivery_location <> concat_ws('|',
      btrim(split_part(p_delivery_location, '|', 1)),
      btrim(split_part(p_delivery_location, '|', 2)),
      btrim(split_part(p_delivery_location, '|', 3)),
      btrim(split_part(p_delivery_location, '|', 4)))
    or btrim(split_part(p_delivery_location, '|', 1)) = ''
    or btrim(split_part(p_delivery_location, '|', 2)) = ''
    or btrim(split_part(p_delivery_location, '|', 3)) = ''
    or split_part(p_delivery_location, '|', 4) !~ '^[1-8][0-9]{5}$'
  then raise exception 'Invalid delivery location'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    raise exception 'Invalid order items';
  end if;
  select * into v_settings from public.store_settings where id=1;
  if not found then raise exception 'Store settings are missing'; end if;
  if cardinality(v_settings.delivery_locations) = 0 or not (p_delivery_location = any(v_settings.delivery_locations)) then
    raise exception 'Delivery is not available at this location';
  end if;
  if p_payment_method = 'upi' and (v_settings.upi_id = '' or p_payment_screenshot is null) then
    raise exception 'UPI payment is not configured or proof is missing';
  elsif p_payment_method = 'whatsapp' and v_settings.whatsapp_number = '' then
    raise exception 'WhatsApp payment is not configured';
  elsif p_payment_method = 'cod' and not v_settings.cod_enabled then
    raise exception 'Cash on delivery is not available';
  elsif p_payment_method not in ('upi','whatsapp','cod') then
    raise exception 'Invalid payment method';
  end if;
  if p_payment_method = 'upi' and p_payment_screenshot <> (
     v_user::text || '/' || p_request_id::text ||
     case when p_payment_screenshot like '%.png' then '.png' else '.jpg' end
  ) then
    raise exception 'Invalid payment proof path';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    where product_id is null or quantity is null or quantity < 1 or quantity > 99
  ) then raise exception 'Invalid product quantity'; end if;
  if exists (
    select 1 from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by product_id having sum(quantity) > 99
  ) then raise exception 'Maximum quantity per product is 99'; end if;
  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id order by x.product_id
  loop
    select * into v_product from public.products where id=v_item.product_id and active=true for update;
    if v_product.id is null or v_product.stock < v_item.quantity then raise exception 'Product unavailable or out of stock'; end if;
    v_subtotal := v_subtotal + coalesce(v_product.discount_price,v_product.price)*v_item.quantity;
  end loop;
  v_delivery := case when v_subtotal >= v_settings.free_delivery_threshold then 0 else v_settings.delivery_charge end;
  v_total := v_subtotal + v_delivery;
  insert into public.orders(user_id,customer_name,phone,email,address,payment_method,status,subtotal,delivery_charge,total,payment_screenshot,request_id)
  values(v_user,p_customer_name,p_phone,nullif(p_email,''),concat_ws(', ', trim(p_address), replace(p_delivery_location, '|', ', '), 'India'),p_payment_method,
         case when p_payment_method='upi' then 'pending_verification' else 'pending' end,
         v_subtotal,v_delivery,v_total,p_payment_screenshot,p_request_id) returning id into v_order_id;
  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id order by x.product_id
  loop
    select * into v_product from public.products where id=v_item.product_id for update;
    insert into public.order_items(order_id,product_id,product_name,quantity,unit_price)
    values(v_order_id,v_product.id,v_product.name,v_item.quantity,coalesce(v_product.discount_price,v_product.price));
    update public.products set stock=stock-v_item.quantity where id=v_product.id;
  end loop;
  return v_order_id;
end;
$$;

create or replace function public.set_order_status(p_order_id uuid, p_status text) returns void language plpgsql security definer set search_path=public as $$
declare v_order public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Admin access is required'; end if;
  if p_status not in ('pending','pending_verification','confirmed','shipped','delivered','cancelled') then
    raise exception 'Invalid order status';
  end if;
  select * into v_order from public.orders where id=p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status = p_status then return; end if;
  if v_order.status = 'pending' and p_status not in ('confirmed','cancelled')
     or v_order.status = 'pending_verification' and p_status not in ('confirmed','cancelled')
     or v_order.status = 'confirmed' and p_status not in ('shipped','cancelled')
     or v_order.status = 'shipped' and p_status <> 'delivered'
     or v_order.status in ('delivered','cancelled') then
    raise exception 'That order status transition is not allowed';
  end if;
  if p_status = 'cancelled' and v_order.status <> 'cancelled' then
    update public.products p set stock=p.stock + i.quantity
    from public.order_items i where i.order_id=p_order_id and i.product_id=p.id;
  end if;
  update public.orders set status=p_status where id=p_order_id;
end;
$$;

create or replace function public.cancel_own_order(p_order_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare v_order public.orders%rowtype;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  select * into v_order from public.orders where id=p_order_id and user_id=auth.uid() for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status = 'cancelled' then return; end if;
  if v_order.status not in ('pending','pending_verification') then
    raise exception 'Only pending orders can be cancelled by the customer';
  end if;
  update public.products p set stock=p.stock + i.quantity
  from public.order_items i where i.order_id=p_order_id and i.product_id=p.id;
  update public.orders set status='cancelled' where id=p_order_id;
end;
$$;

revoke all on function public.place_order(text,text,text,text,text,text,jsonb,uuid,text) from public;
grant execute on function public.place_order(text,text,text,text,text,text,jsonb,uuid,text) to authenticated;
revoke all on function public.set_order_status(uuid,text) from public;
grant execute on function public.set_order_status(uuid,text) to authenticated;
revoke all on function public.cancel_own_order(uuid) from public;
grant execute on function public.cancel_own_order(uuid) to authenticated;
