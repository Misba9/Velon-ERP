-- Razorpay one-time order onboarding: business owner + subscription after payment.

alter table public.businesses
  add column if not exists owner_id uuid references auth.users(id) on delete set null;

create index if not exists businesses_owner_id_idx on public.businesses (owner_id);

alter table public.subscriptions
  add column if not exists razorpay_order_id text;

create unique index if not exists subscriptions_razorpay_order_uidx
  on public.subscriptions (razorpay_order_id)
  where razorpay_order_id is not null;
