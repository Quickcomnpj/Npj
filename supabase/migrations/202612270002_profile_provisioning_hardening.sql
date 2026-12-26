-- Harden profile provisioning and prevent users changing their own role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid()
$$;

drop policy if exists "Profile owner updates own profile" on public.profiles;
create policy "Profile owner updates own profile fields" on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid() and role = public.current_app_role());

-- Note: order creation still needs a server-side transactional RPC that validates
-- product prices and stock, reserves inventory, and creates order + order_items atomically.
