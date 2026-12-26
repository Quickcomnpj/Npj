create or replace function public.place_marketplace_order(
  p_items jsonb, p_recipient_name text, p_phone text, p_address_line text,
  p_area text default 'Nepalgunj', p_landmark text default null,
  p_delivery_mode text default 'platform_rider'
)
returns table(order_id uuid, order_number bigint)
language plpgsql security definer set search_path = ''
as $$
declare
  v_customer uuid := auth.uid(); v_shop_id uuid; v_product record; v_item jsonb;
  v_qty integer; v_subtotal numeric(12,2) := 0; v_address_id uuid;
  v_order_id uuid; v_order_number bigint;
begin
  if v_customer is null then raise exception 'Please sign in before placing an order'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your cart is empty'; end if;
  if (select count(*) from jsonb_array_elements(p_items)) <> (select count(distinct value->>'product_id') from jsonb_array_elements(p_items)) then
    raise exception 'Duplicate products are not allowed in one checkout';
  end if;
  if coalesce(trim(p_recipient_name), '') = '' or coalesce(trim(p_phone), '') = '' or coalesce(trim(p_address_line), '') = '' then raise exception 'Recipient name, phone and delivery address are required'; end if;
  if p_delivery_mode not in ('platform_rider','shop_delivery','customer_pickup') then raise exception 'Invalid delivery option'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if coalesce(v_item->>'product_id','') = '' then raise exception 'Invalid product in cart'; end if;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 50 then raise exception 'Invalid quantity'; end if;
    select p.id,p.shop_id,p.name,p.price,p.stock_quantity,p.is_available,s.status as shop_status into v_product
    from public.products p join public.shops s on s.id=p.shop_id
    where p.id=(v_item->>'product_id')::uuid for update of p;
    if not found or not v_product.is_available or v_product.shop_status <> 'approved' then raise exception 'A product in your cart is no longer available'; end if;
    if v_product.stock_quantity < v_qty then raise exception 'Insufficient stock for %',v_product.name; end if;
    if v_shop_id is null then v_shop_id:=v_product.shop_id; elsif v_shop_id<>v_product.shop_id then raise exception 'Please place separate orders for products from different shops'; end if;
    v_subtotal:=v_subtotal+(v_product.price*v_qty);
  end loop;
  if p_delivery_mode='shop_delivery' and not exists(select 1 from public.shops s where s.id=v_shop_id and s.accepts_shop_delivery) then raise exception 'This shop does not offer its own delivery'; end if;
  insert into public.customer_addresses(customer_id,label,recipient_name,phone,address_line,area,landmark,is_default)
  values(v_customer,'Delivery',trim(p_recipient_name),trim(p_phone),trim(p_address_line),coalesce(nullif(trim(p_area),''),'Nepalgunj'),nullif(trim(p_landmark),''),false)
  returning id into v_address_id;
  insert into public.orders(customer_id,shop_id,address_id,status,delivery_mode,payment_method,payment_status,subtotal,delivery_fee,commission_amount,total)
  values(v_customer,v_shop_id,v_address_id,'placed',p_delivery_mode::public.delivery_mode,'cash_on_delivery','pending',v_subtotal,0,0,v_subtotal)
  returning id,orders.order_number into v_order_id,v_order_number;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty:=(v_item->>'quantity')::integer;
    select p.id,p.name,p.price into v_product from public.products p where p.id=(v_item->>'product_id')::uuid for update;
    insert into public.order_items(order_id,product_id,product_name_snapshot,unit_price,quantity,line_total)
    values(v_order_id,v_product.id,v_product.name,v_product.price,v_qty,v_product.price*v_qty);
    update public.products set stock_quantity=stock_quantity-v_qty where id=v_product.id;
  end loop;
  return query select v_order_id,v_order_number;
end;
$$;
revoke all on function public.place_marketplace_order(jsonb,text,text,text,text,text,text) from public,anon;
grant execute on function public.place_marketplace_order(jsonb,text,text,text,text,text,text) to authenticated;
drop policy if exists "Customers create own orders" on public.orders;
drop policy if exists "Customers add items to own placed order" on public.order_items;
revoke insert on public.orders, public.order_items from authenticated;
