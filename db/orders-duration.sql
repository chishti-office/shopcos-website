-- shopcos: checkout order duration (hina, 2026-12-15)
-- Run once in the Supabase SQL editor (project: shopcos-soft).
-- Until this runs, checkout keeps the chosen duration in order notes.
alter table public.orders add column if not exists duration text;
