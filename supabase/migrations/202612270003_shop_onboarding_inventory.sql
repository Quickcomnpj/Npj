-- Shop onboarding and inventory permissions.
create or replace function public.guard_shop_status_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and coalesce(public.current_app_role()::text, '') <> 'admin' then
    raise exception 'Only an administrator can change shop approval status';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_shop_status_change on public.shops;
create trigger guard_shop_status_change
before update on public.shops
for each row execute function public.guard_shop_status_change();

revoke all on function public.guard_shop_status_change() from public, anon, authenticated;

drop policy if exists "Shop owner adds own products" on public.products;
create policy "Shop owner adds own products" on public.products
for insert to authenticated
with check (
  exists (
    select 1 from public.shops s
    where s.id = shop_id and s.owner_id = auth.uid()
  )
);

drop policy if exists "Admin manages shop approvals" on public.shops;
create policy "Admin manages shop approvals" on public.shops
for update to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

grant select on public.categories to anon, authenticated;
grant select on public.shops, public.products to anon, authenticated;
grant insert, select, update on public.shops to authenticated;
grant insert, select, update, delete on public.products to authenticated;
