-- Daily license key model (hina 2026-12-15): admin assigns a duration
-- (7days / 15days / 1month / 6months / lifetime) per user. The type and
-- trial_ends_at (period end) + license_key fields already exist and the
-- software works with those alone. These two columns are optional extras
-- for reporting; run once in Supabase SQL editor when convenient.
alter table public.licenses add column if not exists duration_days integer;
alter table public.licenses add column if not exists starts_at timestamptz;
