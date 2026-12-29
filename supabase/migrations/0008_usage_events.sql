-- First-party usage tracking. Holds no personal data: no IP, device, cookie or user id.
-- Where a poll was created. Null for polls made before this migration.
alter table public.polls add column source text check (source in ('dashboard','assistant'));

create table public.events (
  id bigint generated always as identity primary key,
  name text not null check (name in ('link_opened')),
  poll_id uuid not null references public.polls(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index events_poll_idx on public.events(poll_id, name);
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
