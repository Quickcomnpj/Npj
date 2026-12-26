drop policy if exists "Seller updates own shop" on public.shops;
create policy "Admins view all shops"
on public.shops for select to authenticated
using ((select public.current_app_role()) = 'admin'::public.app_role);
revoke update on public.shops from authenticated;
grant update (status) on public.shops to authenticated;
