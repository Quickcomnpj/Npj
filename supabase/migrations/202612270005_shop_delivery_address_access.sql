create policy "Shop owners view delivery addresses" on public.customer_addresses for select to authenticated
using (exists(select 1 from public.orders o join public.shops s on s.id=o.shop_id where o.address_id=customer_addresses.id and s.owner_id=(select auth.uid())));
