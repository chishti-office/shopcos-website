-- shopcos: CATEGORY LOCK (hina, 2026-11-21)
-- When a customer activates a plan they choose exactly ONE shop category
-- (kiryana / medical / garments / mobile / restaurant / wholesale). The
-- choice is written onto their license; the software's cloud sync reads it
-- and unlocks ONLY that category's portion — every other category stays
-- visible but locked. The category is chosen ONCE and cannot be changed
-- by the customer (only COS admin can re-issue).
--
-- Run ONCE in the Supabase SQL editor (project: shopcos-soft).
-- Safe to re-run: both ALTERs are idempotent.
-- Until this runs, ALL code fails soft: the checkout still completes the
-- order (the category is kept in the order notes), the admin panel still
-- creates licenses, and the software sync simply skips the category —
-- nothing breaks, the lock just starts applying once the column exists.

-- 1) The license carries the customer's locked category.
alter table public.licenses
  add column if not exists category text;

comment on column public.licenses.category is
  'Category lock (2026-11-21): kiryana | medical | garments | mobile | restaurant | wholesale. NULL = legacy license (no lock). Set at checkout / admin Create License / activation approval; read by the software cloud sync.';

-- 2) The order records the category the customer picked at checkout, so
--    admin order activation can copy it onto the license.
alter table public.orders
  add column if not exists category text;

comment on column public.orders.category is
  'Category lock (2026-11-21): the shop category the customer selected at checkout (one-time choice, shown the cannot-change warning).';
