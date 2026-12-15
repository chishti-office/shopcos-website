-- shopcos: purchasing flow — software list -> duration -> payment
-- screenshot -> Review -> admin approval -> duration key (hina, 2026-12-15)
-- Run once in the Supabase SQL editor (project: shopcos-soft).
-- Until this runs, checkout still lands orders (status 'pending',
-- software/duration kept in notes) — nothing is lost.

-- Columns the flow writes (idempotent; some may already exist).
alter table public.orders add column if not exists duration text;
alter table public.orders add column if not exists phone text;
alter table public.orders add column if not exists city text;
alter table public.orders add column if not exists category text;
alter table public.orders add column if not exists rejection_reason text;

-- Every software is purchasable, not only the old POS plan levels.
alter table public.orders drop constraint if exists orders_plan_check;
alter table public.orders add constraint orders_plan_check
  check (plan in ('starter','business','professional','enterprise','distribution',
                  'yearly','kiryana_distribution','restaurant','garments','mobile','medical'));

-- Free-trial orders carry no payment.
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('card','crypto','bank','easypaisa','jazzcash','free_trial'));

-- Submitted orders sit in Review until admin approves/rejects.
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending','review','paid','activated','rejected'));

alter table public.orders drop constraint if exists orders_duration_check;
alter table public.orders add constraint orders_duration_check
  check (duration is null or duration in ('7days','15days','1month','6months','1year','lifetime'));

-- Payment screenshot bucket + policies (same as db/orders-schema.sql;
-- repeated here so this one file is enough if that was never run).
insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

drop policy if exists "users upload proofs" on storage.objects;
create policy "users upload proofs" on storage.objects
  for insert with check (bucket_id = 'payment-proofs' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "users read own proofs" on storage.objects;
create policy "users read own proofs" on storage.objects
  for select using (bucket_id = 'payment-proofs' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "admin read all proofs" on storage.objects;
create policy "admin read all proofs" on storage.objects
  for select using (bucket_id = 'payment-proofs' and auth.jwt() ->> 'email' = 'chishtioffice2@gmail.com');
