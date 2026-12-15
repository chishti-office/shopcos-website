-- shopcos: activation request duration + amount (hina, 2026-12-15)
-- Run once in the Supabase SQL editor (project: shopcos-soft).
-- WHY: Distribution-level requests failed because the original check
-- constraints only allowed plan in (starter/business/professional/
-- enterprise) and category in (general/medical) — 'yearly'/'distribution'
-- plans and 'mobile' category were rejected by the database, and there
-- was nowhere to store the requested duration/amount.
-- Until this runs, the software still lands requests (duration written
-- into shop_name) — running it makes duration/amount proper columns.

alter table public.activation_requests add column if not exists duration text;
alter table public.activation_requests add column if not exists duration_days integer;
alter table public.activation_requests add column if not exists amount_pkr integer;

alter table public.activation_requests drop constraint if exists activation_requests_plan_check;
alter table public.activation_requests add constraint activation_requests_plan_check
  check (plan in ('starter', 'business', 'professional', 'enterprise', 'distribution', 'yearly'));

alter table public.activation_requests drop constraint if exists activation_requests_category_check;
alter table public.activation_requests add constraint activation_requests_category_check
  check (category in ('general', 'medical', 'mobile'));

alter table public.activation_requests drop constraint if exists activation_requests_duration_check;
alter table public.activation_requests add constraint activation_requests_duration_check
  check (duration is null or duration in ('7days', '15days', '1month', '6months', '1year', 'lifetime'));
