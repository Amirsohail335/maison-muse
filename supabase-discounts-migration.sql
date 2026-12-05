create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,64}$'),
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value numeric not null check (discount_value > 0),
  min_order_amount numeric not null default 0 check (min_order_amount >= 0),
  max_discount_amount numeric check (max_discount_amount is null or max_discount_amount > 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint coupons_percentage_max check (discount_type <> 'percentage' or discount_value <= 100)
);

alter table public.store_settings
  add column if not exists delivery_locations text[] not null default '{}';

alter table public.orders
  add column if not exists coupon_code text,
  add column if not exists discount_amount numeric not null default 0,
  add column if not exists is_fifth_item_reward_used boolean not null default false;

alter table public.orders
  drop constraint if exists orders_discount_amount_check;
alter table public.orders
  add constraint orders_discount_amount_check check (discount_amount >= 0 and discount_amount <= subtotal);

create index if not exists orders_loyalty_user_status_idx
  on public.orders(user_id, status);
create index if not exists order_items_order_id_idx
  on public.order_items(order_id);

alter table public.coupons enable row level security;
grant select on public.coupons to anon, authenticated;
grant insert, update, delete on public.coupons to authenticated;

drop policy if exists "active coupons are public" on public.coupons;
drop policy if exists "admin manages coupons" on public.coupons;
create policy "active coupons are public"
  on public.coupons for select
  using (is_active);
create policy "admin manages coupons"
  on public.coupons for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.coupons
  (code, discount_type, discount_value, min_order_amount, max_discount_amount)
values
  ('WELCOME10', 'percentage', 10, 0, 200),
  ('FLAT100', 'fixed', 100, 799, null)
on conflict (code) do nothing;

create or replace function public.validate_checkout_discount(
  p_items jsonb,
  p_coupon_code text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_subtotal numeric := 0;
  v_delivery numeric := 0;
  v_discount numeric := 0;
  v_final_total numeric := 0;
  v_cart_items bigint := 0;
  v_purchased_items bigint := 0;
  v_rewards_used bigint := 0;
  v_eligible_items bigint := 0;
  v_progress integer := 0;
  v_reward_available boolean := false;
  v_reward_product uuid;
  v_lowest_price numeric;
  v_code text := nullif(upper(trim(coalesce(p_coupon_code, ''))), '');
  v_coupon public.coupons%rowtype;
  v_applied_coupon text := null;
  v_applied_reward text := null;
  v_message text := null;
  v_settings public.store_settings%rowtype;
  v_item record;
begin
  if v_user is null then raise exception 'Sign in to validate discounts'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then
    raise exception 'Invalid cart items';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    where product_id is null or quantity is null or quantity < 1 or quantity > 99
  ) then raise exception 'Invalid cart item quantity'; end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by product_id
    having sum(quantity) > 99
  ) then raise exception 'Maximum quantity per product is 99'; end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    left join public.products p on p.id = x.product_id and p.active
    where p.id is null
  ) then raise exception 'A cart item is unavailable'; end if;

  select coalesce(sum(coalesce(p.discount_price, p.price) * x.quantity), 0),
         coalesce(sum(x.quantity), 0)
    into v_subtotal, v_cart_items
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    join public.products p on p.id = x.product_id and p.active;

  select * into v_settings from public.store_settings where id = 1;
  if not found then raise exception 'Store settings are missing'; end if;
  v_delivery := case
    when v_subtotal = 0 or v_subtotal >= v_settings.free_delivery_threshold then 0
    else v_settings.delivery_charge
  end;

  select coalesce(sum(oi.quantity), 0)
    into v_purchased_items
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    where o.user_id = v_user and o.status = 'delivered';

  select count(*)
    into v_rewards_used
    from public.orders o
    where o.user_id = v_user
      and o.is_fifth_item_reward_used
      and o.status <> 'cancelled';

  v_eligible_items := v_purchased_items + v_cart_items - (v_rewards_used * 5);
  v_reward_available := v_eligible_items >= 5;

  if v_reward_available and v_cart_items > 0 then
    select coalesce(p.discount_price, p.price), p.id
      into v_lowest_price, v_reward_product
      from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
      join public.products p on p.id = x.product_id and p.active
      order by coalesce(p.discount_price, p.price), p.id
      limit 1;
    v_discount := round(v_lowest_price * 0.5, 2);
    v_applied_reward := 'FIFTH_ITEM_50_OFF';
    v_message := 'Your 50% fifth-item reward is applied to the lowest-priced item.';
  elsif v_code is not null then
    select * into v_coupon from public.coupons where code = v_code;
    if not found or not v_coupon.is_active then
      v_message := 'That coupon code is invalid or inactive.';
    elsif v_coupon.expires_at is not null and v_coupon.expires_at <= now() then
      v_message := 'That coupon code has expired.';
    elsif v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
      v_message := 'That coupon has reached its usage limit.';
    elsif v_subtotal < v_coupon.min_order_amount then
      v_message := 'Your order does not meet the minimum amount for that coupon.';
    else
      if v_coupon.discount_type = 'percentage' then
        v_discount := round(v_subtotal * v_coupon.discount_value / 100, 2);
        if v_coupon.max_discount_amount is not null then
          v_discount := least(v_discount, v_coupon.max_discount_amount);
        end if;
      else
        v_discount := least(v_coupon.discount_value, v_subtotal);
      end if;
      v_discount := least(v_discount, v_subtotal);
      v_applied_coupon := v_coupon.code;
      v_message := 'Coupon applied.';
    end if;
  end if;

  v_final_total := greatest(0, v_subtotal + v_delivery - v_discount);
  v_progress := case
    when v_reward_available then 4
    else greatest(0, least(4, v_eligible_items::integer))
  end;

  return jsonb_build_object(
    'subtotal', v_subtotal,
    'delivery', v_delivery,
    'discount', v_discount,
    'finalTotal', v_final_total,
    'couponCode', v_applied_coupon,
    'couponApplied', v_applied_coupon is not null,
    'appliedReward', v_applied_reward,
    'message', v_message,
    'loyaltyProgress', jsonb_build_object(
      'progress', v_progress,
      'requiredItems', 4,
      'rewardAvailable', v_reward_available,
      'eligibleItems', greatest(0, v_eligible_items)
    )
  );
end;
$$;

drop function if exists public.place_order(text,text,text,text,text,text,jsonb,uuid,text);
create or replace function public.place_order(
  p_customer_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_delivery_location text,
  p_payment_method text,
  p_items jsonb,
  p_request_id uuid,
  p_payment_screenshot text default null,
  p_coupon_code text default null
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_order_id uuid;
  v_subtotal numeric;
  v_delivery numeric;
  v_discount numeric;
  v_total numeric;
  v_settings public.store_settings%rowtype;
  v_quote jsonb;
  v_coupon_code text;
  v_reward_used boolean;
  v_item record;
  v_product public.products%rowtype;
  v_existing uuid;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_request_id is null then raise exception 'Invalid checkout request'; end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(v_user::text || ':' || p_request_id::text, 0));
  select id into v_existing
    from public.orders
    where user_id = v_user and request_id = p_request_id;
  if v_existing is not null then return v_existing; end if;

  if length(trim(p_customer_name)) < 2 or length(trim(p_customer_name)) > 100 then raise exception 'Invalid customer name'; end if;
  if p_phone is null or p_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Invalid phone number'; end if;
  if p_email is not null and p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Invalid email address'; end if;
  if p_address is null or length(trim(p_address)) < 5 or length(trim(p_address)) > 300 then raise exception 'Invalid street address'; end if;
  if p_payment_method not in ('upi', 'whatsapp', 'cod') then raise exception 'Invalid payment method'; end if;

  select * into v_settings from public.store_settings where id = 1;
  if not found then raise exception 'Store settings are missing'; end if;
  if p_delivery_location is null or cardinality(v_settings.delivery_locations) = 0
    or not (p_delivery_location = any(v_settings.delivery_locations))
  then raise exception 'Delivery is not available at this location'; end if;
  if p_payment_method = 'upi' and (v_settings.upi_id = '' or p_payment_screenshot is null) then
    raise exception 'UPI payment is not configured or proof is missing';
  elsif p_payment_method = 'whatsapp' and v_settings.whatsapp_number = '' then
    raise exception 'WhatsApp payment is not configured';
  elsif p_payment_method = 'cod' and not v_settings.cod_enabled then
    raise exception 'Cash on delivery is not available';
  end if;
  if p_payment_method = 'upi' and p_payment_screenshot <> (
    v_user::text || '/' || p_request_id::text ||
    case when p_payment_screenshot like '%.png' then '.png' else '.jpg' end
  ) then raise exception 'Invalid payment proof path'; end if;

  v_quote := public.validate_checkout_discount(p_items, p_coupon_code);
  v_coupon_code := v_quote->>'couponCode';
  v_reward_used := coalesce(v_quote->>'appliedReward' = 'FIFTH_ITEM_50_OFF', false);

  if v_coupon_code is not null then
    perform 1 from public.coupons where code = v_coupon_code for update;
    if not found then raise exception 'Coupon is no longer available'; end if;
    v_quote := public.validate_checkout_discount(p_items, p_coupon_code);
    v_coupon_code := v_quote->>'couponCode';
    if v_coupon_code is null then
      raise exception '%', coalesce(v_quote->>'message', 'Coupon is no longer valid');
    end if;
  elsif nullif(upper(trim(coalesce(p_coupon_code, ''))), '') is not null and not v_reward_used then
    raise exception '%', coalesce(v_quote->>'message', 'Coupon code is invalid');
  end if;

  v_subtotal := (v_quote->>'subtotal')::numeric;
  v_delivery := (v_quote->>'delivery')::numeric;
  v_discount := (v_quote->>'discount')::numeric;
  v_total := (v_quote->>'finalTotal')::numeric;
  if v_subtotal <= 0 then raise exception 'Your bag is empty'; end if;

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
    select * into v_product
      from public.products
      where id = v_item.product_id and active = true
      for update;
    if v_product.id is null or v_product.stock < v_item.quantity then
      raise exception 'Product unavailable or out of stock';
    end if;
  end loop;

  insert into public.orders(
    user_id, customer_name, phone, email, address, payment_method, status,
    subtotal, delivery_charge, total, payment_screenshot, request_id,
    coupon_code, discount_amount, is_fifth_item_reward_used
  )
  values (
    v_user, p_customer_name, p_phone, nullif(p_email, ''),
    concat_ws(', ', trim(p_address), replace(p_delivery_location, '|', ', '), 'India'),
    p_payment_method,
    case when p_payment_method = 'upi' then 'pending_verification' else 'pending' end,
    v_subtotal, v_delivery, v_total, p_payment_screenshot, p_request_id,
    v_coupon_code, v_discount, v_reward_used
  ) returning id into v_order_id;

  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id order by x.product_id
  loop
    select * into v_product from public.products where id = v_item.product_id for update;
    insert into public.order_items(order_id, product_id, product_name, quantity, unit_price)
    values (
      v_order_id, v_product.id, v_product.name, v_item.quantity,
      coalesce(v_product.discount_price, v_product.price)
    );
    update public.products set stock = stock - v_item.quantity where id = v_product.id;
  end loop;

  if v_coupon_code is not null then
    update public.coupons
      set used_count = used_count + 1
      where code = v_coupon_code
        and is_active
        and (usage_limit is null or used_count < usage_limit)
        and (expires_at is null or expires_at > now());
    if not found then raise exception 'Coupon is no longer available'; end if;
  end if;

  return v_order_id;
end;
$$;

create or replace function public.set_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Admin access is required'; end if;
  if p_status not in ('pending','pending_verification','confirmed','shipped','delivered','cancelled') then
    raise exception 'Invalid order status';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status = p_status then return; end if;
  if v_order.status = 'pending' and p_status not in ('confirmed','cancelled')
     or v_order.status = 'pending_verification' and p_status not in ('confirmed','cancelled')
     or v_order.status = 'confirmed' and p_status not in ('shipped','cancelled')
     or v_order.status = 'shipped' and p_status <> 'delivered'
     or v_order.status in ('delivered','cancelled') then
    raise exception 'That order status transition is not allowed';
  end if;
  if p_status = 'cancelled' then
    update public.products p set stock = p.stock + i.quantity
      from public.order_items i
      where i.order_id = p_order_id and i.product_id = p.id;
    if v_order.coupon_code is not null then
      update public.coupons set used_count = greatest(used_count - 1, 0)
        where code = v_order.coupon_code;
    end if;
  end if;
  update public.orders set status = p_status where id = p_order_id;
end;
$$;

create or replace function public.cancel_own_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  select * into v_order
    from public.orders
    where id = p_order_id and user_id = auth.uid()
    for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status = 'cancelled' then return; end if;
  if v_order.status not in ('pending','pending_verification') then
    raise exception 'Only pending orders can be cancelled by the customer';
  end if;
  update public.products p set stock = p.stock + i.quantity
    from public.order_items i
    where i.order_id = p_order_id and i.product_id = p.id;
  if v_order.coupon_code is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0)
      where code = v_order.coupon_code;
  end if;
  update public.orders set status = 'cancelled' where id = p_order_id;
end;
$$;

revoke all on function public.validate_checkout_discount(jsonb, text) from public;
grant execute on function public.validate_checkout_discount(jsonb, text) to authenticated;
revoke all on function public.place_order(text,text,text,text,text,text,jsonb,uuid,text,text) from public;
grant execute on function public.place_order(text,text,text,text,text,text,jsonb,uuid,text,text) to authenticated;
revoke all on function public.set_order_status(uuid,text) from public;
grant execute on function public.set_order_status(uuid,text) to authenticated;
revoke all on function public.cancel_own_order(uuid) from public;
grant execute on function public.cancel_own_order(uuid) to authenticated;
