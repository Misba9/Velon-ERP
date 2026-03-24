-- Ensure profiles table shape and role consistency.
-- Canonical roles for product auth: sales_partner, business_owner.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'business_owner'
    check (role in ('business_owner', 'sales_partner')),
  business_id uuid references public.businesses(id) on delete set null
);

alter table public.profiles
  add column if not exists email text;

alter table public.profiles
  add column if not exists role text;

alter table public.profiles
  add column if not exists business_id uuid;

-- Normalize inconsistent role data before enforcing strict role check.
update public.profiles
set role = case
  when role = 'sales_partner' then 'sales_partner'
  else 'business_owner'
end
where role is distinct from case
  when role = 'sales_partner' then 'sales_partner'
  else 'business_owner'
end;

update public.profiles
set role = 'business_owner'
where role is null;

-- Fill missing emails from auth.users.
update public.profiles p
set email = au.email
from auth.users au
where au.id = p.id
  and (p.email is null or length(trim(p.email)) = 0);

alter table public.profiles
  alter column role set default 'business_owner';

alter table public.profiles
  alter column role set not null;

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      drop constraint profiles_role_check;
  end if;
end $$;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('business_owner', 'sales_partner'));

-- Ensure PK exists on id.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'p'
  ) then
    alter table public.profiles
      add primary key (id);
  end if;
end $$;

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_business_id_idx on public.profiles (business_id);
create index if not exists profiles_email_idx on public.profiles (email);

