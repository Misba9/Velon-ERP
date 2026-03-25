-- Medical Smart ERP - Manual schema for Supabase SQL Editor
-- Run this file in Supabase Dashboard -> SQL Editor.
-- No CLI migration commands required.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Legacy cleanup / compatibility
-- ---------------------------------------------------------------------------
-- If an old schema used `order_items`, standardize to `invoice_items`.
do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public' and table_name = 'order_items'
  ) and not exists (
    select 1
    from information_schema.tables
    where table_schema = 'public' and table_name = 'invoice_items'
  ) then
    execute 'alter table public.order_items rename to invoice_items';
  end if;
end $$;

-- Optional cleanup for duplicate/legacy tables (keep commented unless ready):
-- drop table if exists public.order_items cascade;
-- drop table if exists public.inventory_purchases cascade;
-- drop table if exists public.suppliers cascade;
-- drop table if exists public.partner_leads cascade;

-- ---------------------------------------------------------------------------
-- businesses
-- ---------------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text,
  country text,
  subscription_plan text,
  owner_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists businesses_name_idx on public.businesses (name);
create index if not exists businesses_owner_id_idx on public.businesses (owner_id);

-- ---------------------------------------------------------------------------
-- profiles (role source for auth-aligned user profile)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'business_owner'
    check (role in ('business_owner', 'sales_partner')),
  business_id uuid references public.businesses(id) on delete set null,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_business_id_idx on public.profiles (business_id);
create index if not exists profiles_email_idx on public.profiles (email);

-- ---------------------------------------------------------------------------
-- users (auth-linked app profile)
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text,
  role text not null default 'staff'
    check (role in ('business_owner', 'sales_partner', 'staff', 'admin', 'super_admin')),
  business_id uuid references public.businesses(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists users_business_id_idx on public.users (business_id);
create index if not exists users_email_idx on public.users (email);
create index if not exists users_role_idx on public.users (role);

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  composition text,
  schedule_type text,
  barcode text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_business_id_idx on public.products (business_id);
create index if not exists products_business_name_idx on public.products (business_id, name);
create unique index if not exists products_business_barcode_uidx
  on public.products (business_id, barcode)
  where barcode is not null and length(trim(barcode)) > 0;

-- ---------------------------------------------------------------------------
-- inventory_batches
-- ---------------------------------------------------------------------------
create table if not exists public.inventory_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  business_id uuid not null references public.businesses(id) on delete cascade,
  batch_no text not null,
  expiry_date date,
  quantity numeric(18, 4) not null default 0 check (quantity >= 0),
  purchase_price numeric(18, 4) not null default 0 check (purchase_price >= 0),
  selling_price numeric(18, 4) not null default 0 check (selling_price >= 0),
  reorder_point numeric(18, 4) not null default 10,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, batch_no)
);

create index if not exists inventory_batches_product_id_idx on public.inventory_batches (product_id);
create index if not exists inventory_batches_business_id_idx on public.inventory_batches (business_id);
create index if not exists inventory_batches_expiry_idx
  on public.inventory_batches (product_id, expiry_date nulls last, created_at);

-- ---------------------------------------------------------------------------
-- customers
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text,
  credit_balance numeric(18, 4) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists customers_business_id_idx on public.customers (business_id);
create index if not exists customers_phone_idx on public.customers (phone);

-- ---------------------------------------------------------------------------
-- invoices
-- ---------------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  customer_id uuid references public.customers(id) on delete set null,
  total numeric(18, 4) not null default 0 check (total >= 0),
  gst numeric(18, 4) not null default 0 check (gst >= 0),
  status text not null default 'draft' check (status in ('draft', 'posted', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists invoices_business_id_idx on public.invoices (business_id);
create index if not exists invoices_customer_id_idx on public.invoices (customer_id);
create index if not exists invoices_status_idx on public.invoices (business_id, status);

-- ---------------------------------------------------------------------------
-- invoice_items
-- ---------------------------------------------------------------------------
create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric(18, 4) not null check (quantity > 0),
  price numeric(18, 4) not null check (price >= 0),
  stock_deducted boolean not null default false,
  stock_deducted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists invoice_items_business_id_idx on public.invoice_items (business_id);
create index if not exists invoice_items_invoice_id_idx on public.invoice_items (invoice_id);
create index if not exists invoice_items_product_id_idx on public.invoice_items (product_id);
create index if not exists invoice_items_stock_deduction_idx
  on public.invoice_items (invoice_id)
  where stock_deducted = false;

-- Backfill / enforce business_id on existing invoice_items.
alter table public.invoice_items
  add column if not exists business_id uuid;

update public.invoice_items ii
set business_id = i.business_id
from public.invoices i
where ii.invoice_id = i.id
  and ii.business_id is null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'invoice_items_business_id_fkey'
  ) then
    alter table public.invoice_items
      add constraint invoice_items_business_id_fkey
      foreign key (business_id) references public.businesses(id) on delete cascade;
  end if;
end $$;

alter table public.invoice_items
  alter column business_id set not null;

-- ---------------------------------------------------------------------------
-- payments
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  method text not null,
  amount numeric(18, 4) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index if not exists payments_business_id_idx on public.payments (business_id);
create index if not exists payments_invoice_id_idx on public.payments (invoice_id);

-- Backfill / enforce business_id on existing payments.
alter table public.payments
  add column if not exists business_id uuid;

update public.payments p
set business_id = i.business_id
from public.invoices i
where p.invoice_id = i.id
  and p.business_id is null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'payments_business_id_fkey'
  ) then
    alter table public.payments
      add constraint payments_business_id_fkey
      foreign key (business_id) references public.businesses(id) on delete cascade;
  end if;
end $$;

alter table public.payments
  alter column business_id set not null;

-- ---------------------------------------------------------------------------
-- subscriptions
-- ---------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan text not null,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'past_due', 'cancelled', 'expired')),
  expiry_date date,
  razorpay_subscription_id text,
  razorpay_customer_id text,
  razorpay_order_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_business_id_idx on public.subscriptions (business_id);
create index if not exists subscriptions_status_idx on public.subscriptions (status);
create index if not exists subscriptions_business_status_idx on public.subscriptions (business_id, status);
create unique index if not exists subscriptions_razorpay_sub_uidx
  on public.subscriptions (razorpay_subscription_id)
  where razorpay_subscription_id is not null;
create unique index if not exists subscriptions_razorpay_order_uidx
  on public.subscriptions (razorpay_order_id)
  where razorpay_order_id is not null;

-- ---------------------------------------------------------------------------
-- leads (sales)
-- ---------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  name text not null,
  phone text,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'converted', 'lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_partner_id_idx on public.leads (partner_id);
create index if not exists leads_business_id_idx on public.leads (business_id);

-- Add business_id to existing leads tables.
alter table public.leads
  add column if not exists business_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'leads_business_id_fkey'
  ) then
    alter table public.leads
      add constraint leads_business_id_fkey
      foreign key (business_id) references public.businesses(id) on delete set null;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- commissions
-- ---------------------------------------------------------------------------
create table if not exists public.commissions (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.users(id) on delete restrict,
  business_id uuid not null references public.businesses(id) on delete cascade,
  amount numeric(18, 4) not null check (amount >= 0),
  created_at timestamptz not null default now()
);

create index if not exists commissions_partner_id_idx on public.commissions (partner_id);
create index if not exists commissions_business_id_idx on public.commissions (business_id);

-- ---------------------------------------------------------------------------
-- Generic updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at before update on public.businesses
for each row execute function public.set_updated_at();

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at before update on public.users
for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products
for each row execute function public.set_updated_at();

drop trigger if exists trg_inventory_batches_updated_at on public.inventory_batches;
create trigger trg_inventory_batches_updated_at before update on public.inventory_batches
for each row execute function public.set_updated_at();

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at before update on public.customers
for each row execute function public.set_updated_at();

drop trigger if exists trg_invoices_updated_at on public.invoices;
create trigger trg_invoices_updated_at before update on public.invoices
for each row execute function public.set_updated_at();

drop trigger if exists trg_subscriptions_updated_at on public.subscriptions;
create trigger trg_subscriptions_updated_at before update on public.subscriptions
for each row execute function public.set_updated_at();

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at before update on public.leads
for each row execute function public.set_updated_at();

-- Keep users and profiles roles aligned (profiles is canonical role store).
create or replace function public.sync_profile_to_users()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  select email into v_email from auth.users where id = new.id;

  insert into public.users (id, name, email, role, business_id)
  values (
    new.id,
    nullif(trim(new.full_name), ''),
    v_email,
    new.role,
    null
  )
  on conflict (id) do update
  set
    name = coalesce(nullif(trim(new.full_name), ''), public.users.name),
    email = coalesce(v_email, public.users.email),
    role = excluded.role,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists trg_sync_profile_to_users on public.profiles;
create trigger trg_sync_profile_to_users
after insert or update on public.profiles
for each row
execute function public.sync_profile_to_users();

-- ---------------------------------------------------------------------------
-- Inventory deduction trigger:
-- On invoice_items insert -> deduct stock from inventory_batches (FIFO).
-- Applies only when invoice status is posted.
-- ---------------------------------------------------------------------------
create or replace function public.apply_invoice_item_stock_deduction(p_invoice_item_id uuid)
returns void
language plpgsql
as $$
declare
  v_item record;
  v_invoice record;
  v_need numeric(18, 4);
  v_batch record;
  v_take numeric(18, 4);
begin
  select * into v_item
  from public.invoice_items
  where id = p_invoice_item_id
  for update;

  if not found then
    raise exception 'invoice item % not found', p_invoice_item_id;
  end if;

  if v_item.stock_deducted then
    return;
  end if;

  select * into v_invoice
  from public.invoices
  where id = v_item.invoice_id;

  if not found then
    raise exception 'invoice % not found', v_item.invoice_id;
  end if;

  if v_invoice.status is distinct from 'posted' then
    return;
  end if;

  v_need := v_item.quantity;

  for v_batch in
    select *
    from public.inventory_batches
    where
      product_id = v_item.product_id
      and business_id = v_invoice.business_id
      and quantity > 0
      and (expiry_date is null or expiry_date >= current_date)
    order by expiry_date nulls last, created_at asc, id asc
    for update
  loop
    exit when v_need <= 0;

    v_take := least(v_need, v_batch.quantity);

    update public.inventory_batches
    set
      quantity = quantity - v_take,
      updated_at = now()
    where id = v_batch.id;

    v_need := v_need - v_take;
  end loop;

  if v_need > 0 then
    raise exception
      'Insufficient sellable stock for product % (short by %). Expired batches cannot be sold.',
      v_item.product_id,
      v_need;
  end if;

  update public.invoice_items
  set
    stock_deducted = true,
    stock_deducted_at = now()
  where id = p_invoice_item_id;
end;
$$;

create or replace function public.trg_invoice_items_stock_deduction()
returns trigger
language plpgsql
as $$
declare
  v_business_id uuid;
begin
  select business_id into v_business_id
  from public.invoices
  where id = new.invoice_id;

  if v_business_id is null then
    raise exception 'invoice % not found', new.invoice_id;
  end if;

  if new.business_id is distinct from v_business_id then
    raise exception 'invoice_items.business_id must match invoices.business_id';
  end if;

  if exists (
    select 1
    from public.invoices i
    where i.id = new.invoice_id and i.status = 'posted'
  ) then
    perform public.apply_invoice_item_stock_deduction(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_invoice_items_stock on public.invoice_items;
create trigger trg_invoice_items_stock
after insert on public.invoice_items
for each row
execute function public.trg_invoice_items_stock_deduction();

-- Ensure invoice_items.business_id defaults from parent invoice when omitted.
create or replace function public.trg_invoice_items_fill_business_id()
returns trigger
language plpgsql
as $$
begin
  if new.business_id is null then
    select i.business_id into new.business_id
    from public.invoices i
    where i.id = new.invoice_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_invoice_items_fill_business_id on public.invoice_items;
create trigger trg_invoice_items_fill_business_id
before insert on public.invoice_items
for each row
execute function public.trg_invoice_items_fill_business_id();

-- Ensure payments.business_id defaults from parent invoice when omitted.
create or replace function public.trg_payments_fill_business_id()
returns trigger
language plpgsql
as $$
begin
  if new.business_id is null then
    select i.business_id into new.business_id
    from public.invoices i
    where i.id = new.invoice_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_payments_fill_business_id on public.payments;
create trigger trg_payments_fill_business_id
before insert on public.payments
for each row
execute function public.trg_payments_fill_business_id();

create or replace function public.trg_invoices_post_stock_deduction()
returns trigger
language plpgsql
as $$
declare
  r record;
begin
  if new.status = 'posted' and old.status is distinct from 'posted' then
    for r in
      select id
      from public.invoice_items
      where invoice_id = new.id and stock_deducted = false
    loop
      perform public.apply_invoice_item_stock_deduction(r.id);
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_invoices_post_stock on public.invoices;
create trigger trg_invoices_post_stock
after update of status on public.invoices
for each row
execute function public.trg_invoices_post_stock_deduction();

