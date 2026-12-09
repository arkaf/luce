-- The Pro waitlist (apps/docs/src/pages/pro.astro), in the Supabase project
-- the owner already runs. Visitors can add a row and nothing else: no
-- select, update or delete for anon. Read it with the service role or SQL.
create table if not exists public.luce_waitlist (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) between 5 and 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  interest text check (interest is null or char_length(interest) <= 40),
  created_at timestamptz not null default now()
);
create unique index if not exists luce_waitlist_email on public.luce_waitlist (lower(email));
alter table public.luce_waitlist enable row level security;
create policy luce_waitlist_insert on public.luce_waitlist for insert to anon, authenticated with check (true);
revoke all on public.luce_waitlist from anon, authenticated;
grant insert (email, interest) on public.luce_waitlist to anon, authenticated;
grant all on public.luce_waitlist to service_role;
