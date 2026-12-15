-- shopcos: ONE-TIME 7-day trial per account per software (hina, 2026-12-15)
-- "7-day trial wo ONE TIME milega, us ke baad nahi milega."
-- Run once in the Supabase SQL editor (project: shopcos-soft).
-- Until this runs, checkout/admin fall back to checking licenses + orders
-- + activation_requests — the rule still applies, this table makes it
-- durable even after a trial license is upgraded/deleted.

create table if not exists public.trial_history (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid,
  email      text not null,
  software   text not null,  -- starter/kiryana_distribution/enterprise/restaurant/garments/mobile/medical
  source     text,           -- checkout/order/activation_request/backfill
  source_id  text,
  created_at timestamptz not null default now()
);

-- The enforcement: one trial row per account + software, ever.
create unique index if not exists trial_history_once
  on public.trial_history (lower(email), software);

alter table public.trial_history enable row level security;

drop policy if exists "trial_history_own_select" on public.trial_history;
create policy "trial_history_own_select" on public.trial_history
  for select to authenticated
  using (auth.uid() = user_id or lower(email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "trial_history_own_insert" on public.trial_history;
create policy "trial_history_own_insert" on public.trial_history
  for insert to authenticated
  with check (auth.uid() = user_id and lower(email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "trial_history_admin_all" on public.trial_history;
create policy "trial_history_admin_all" on public.trial_history
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'chishtioffice2@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'chishtioffice2@gmail.com');

-- Backfill: existing trial licenses already consumed their one trial.
-- (Software recorded as 'starter' — legacy trials were POS trials; admin
-- can correct a row in the table editor if a trial was for another
-- software. Only core columns are used so this runs before the optional
-- plan/category column SQLs.)
insert into public.trial_history (user_id, email, software, source)
select user_id, email, 'starter', 'backfill'
from public.licenses
where type in ('trial', '7days') and email is not null
on conflict do nothing;
