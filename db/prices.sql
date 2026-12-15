-- shopcos: central PRICE STORE (hina, 2026-12-15).
-- "Admin panel se payment change kar sakte hon — jo edit karein wo har
-- jagah wahi edit ho jaye." The admin edits prices in
-- shopcos.shop/admin → 💳 Payments; every page (homepage cards, cart,
-- checkout, dashboard, downloads) and the POS software read them from
-- this table. Until this file is run, the site/software use the built-in
-- defaults in prices.js / plan-pricing.js — nothing breaks.
-- Run once in the Supabase SQL editor (project: shopcos-soft).
-- Re-running is safe: seed rows use ON CONFLICT DO NOTHING, so prices
-- hina already edited are never overwritten.

create table if not exists public.prices (
  product    text not null,          -- starter/business/professional/yearly/restaurant/kiryana_distribution
-- NOTE (2026-12-15): akela 'Distribution' (enterprise) hina ne khatam kar
-- diya. Live prices table mein purani enterprise rows reh sakti hain —
-- site unhe ignore karti hai, dobara SQL chalana lazmi nahi.
  duration   text not null,          -- 7days/15days/1month/6months/1year/lifetime
  amount_pkr integer not null check (amount_pkr >= 0),
  amount_usd integer not null check (amount_usd >= 0),
  updated_at timestamptz not null default now(),
  primary key (product, duration)
);

alter table public.prices enable row level security;

-- everyone (anon key): READ prices — the public site shows them
drop policy if exists "prices_anon_select" on public.prices;
create policy "prices_anon_select" on public.prices
  for select to anon using (true);
drop policy if exists "prices_auth_select" on public.prices;
create policy "prices_auth_select" on public.prices
  for select to authenticated using (true);

-- ONLY the COS admin may change prices
drop policy if exists "prices_admin_insert" on public.prices;
create policy "prices_admin_insert" on public.prices
  for insert to authenticated
  with check ((auth.jwt() ->> 'email') = 'chishtioffice2@gmail.com');
drop policy if exists "prices_admin_update" on public.prices;
create policy "prices_admin_update" on public.prices
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'chishtioffice2@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'chishtioffice2@gmail.com');
drop policy if exists "prices_admin_delete" on public.prices;
create policy "prices_admin_delete" on public.prices
  for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'chishtioffice2@gmail.com');

-- seed = current rate table (hina, 2026-12-15). 15-day / 6-month are
-- placeholders pending hina's rates; Distribution yearly not stated yet,
-- so no row (site shows it as unavailable, never invented).
insert into public.prices (product, duration, amount_pkr, amount_usd) values
  ('starter','7days',0,0),('starter','15days',1000,4),('starter','1month',2000,7),('starter','6months',6000,22),('starter','1year',10000,36),('starter','lifetime',25000,90),
  ('business','7days',0,0),('business','15days',1000,4),('business','1month',2000,7),('business','6months',6000,22),('business','1year',10000,36),('business','lifetime',40000,145),
  ('professional','7days',0,0),('professional','15days',1000,4),('professional','1month',2000,7),('professional','6months',6000,22),('professional','1year',10000,36),('professional','lifetime',80000,290),
  ('yearly','7days',0,0),('yearly','1month',2000,7),('yearly','1year',10000,36),
  ('restaurant','7days',0,0),('restaurant','15days',1000,4),('restaurant','1month',2000,7),('restaurant','6months',6000,22),('restaurant','1year',10000,36),('restaurant','lifetime',25000,90),
  ('kiryana_distribution','7days',0,0),('kiryana_distribution','15days',1500,5),('kiryana_distribution','1month',3000,11),('kiryana_distribution','6months',7500,27),('kiryana_distribution','1year',15000,54),('kiryana_distribution','lifetime',50000,180)
on conflict (product, duration) do nothing;
