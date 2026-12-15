-- shopcos: admin user details (hina, 2026-12-15) — run once in Supabase SQL editor.
-- Until run: admin shows activation date from created_at, location as —,
-- and checkout keeps phone/city in order notes. Nothing breaks.
alter table public.licenses add column if not exists activated_at timestamptz;
alter table public.licenses add column if not exists city text;
alter table public.orders add column if not exists phone text;
alter table public.orders add column if not exists city text;
