-- Applications sent from the website forms (/volunteer and /help).
-- The website may only INSERT. Nobody can read rows with the public key:
-- the core team reads them in the Supabase dashboard.

create table if not exists public.applications (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  kind        text not null check (kind in ('volunteer', 'help')),
  name        text not null check (char_length(name) between 1 and 100),
  contact     text not null check (char_length(contact) between 3 and 200),
  age         smallint check (age between 10 and 100),
  message     text check (char_length(message) <= 3000),
  consent     boolean not null default false,
  -- A request for help is only accepted with the consent box ticked.
  constraint help_needs_consent check (kind <> 'help' or consent)
);

comment on table public.applications is 'Volunteer and help applications from the website forms. Insert-only for the public key.';

alter table public.applications enable row level security;

-- Visitors (anon role) can add an application, nothing else.
drop policy if exists "Website can submit applications" on public.applications;
create policy "Website can submit applications"
  on public.applications
  for insert
  to anon
  with check (true);

revoke all on public.applications from anon, authenticated;
grant insert on public.applications to anon;

create index if not exists applications_created_at_idx on public.applications (created_at desc);
