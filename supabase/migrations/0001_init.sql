-- PollBox schema. Run in Supabase SQL editor (or `supabase db push`).
create extension if not exists pgcrypto;

create table public.polls (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text check (description is null or char_length(description) <= 1000),
  slug text not null unique check (slug ~ '^[a-z0-9-]{4,80}$'),
  status text not null default 'draft' check (status in ('draft','published','closed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_text text not null check (char_length(btrim(option_text)) between 1 and 120),
  position integer not null check (position >= 0),
  unique (poll_id, position),
  unique (id, poll_id) -- target for the composite FK from votes
);
create index poll_options_poll_idx on public.poll_options(poll_id);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null,
  voter_token_hash text not null,
  created_at timestamptz not null default now(),
  -- rule 4: one vote per browser per poll
  unique (poll_id, voter_token_hash),
  -- rule 5: option must belong to the same poll
  foreign key (option_id, poll_id) references public.poll_options(id, poll_id) on delete cascade
);
create index votes_poll_idx on public.votes(poll_id);

-- touch updated_at
create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger polls_touch before update on public.polls
  for each row execute function public.touch_updated_at();

-- rule 2: max 6 options
create function public.enforce_option_limit() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.poll_options where poll_id = new.poll_id) >= 6 then
    raise exception 'A poll can have at most 6 options' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger poll_options_limit before insert on public.poll_options
  for each row execute function public.enforce_option_limit();

-- rule 6: only published polls accept votes (covers closed and draft)
create function public.enforce_vote_allowed() returns trigger language plpgsql as $$
declare s text;
begin
  select status into s from public.polls where id = new.poll_id;
  if s is distinct from 'published' then
    raise exception 'Poll is not open for voting' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger votes_allowed before insert on public.votes
  for each row execute function public.enforce_vote_allowed();

-- rule 1: published polls need >= 2 options
create function public.enforce_publish_rules() returns trigger language plpgsql as $$
begin
  if new.status = 'published' and old.status is distinct from 'published' then
    if (select count(*) from public.poll_options where poll_id = new.id) < 2 then
      raise exception 'A poll needs at least 2 options to be published' using errcode = 'check_violation';
    end if;
  end if;
  if old.status = 'closed' and new.status <> 'closed' then
    raise exception 'Closed polls cannot be reopened' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger polls_publish_rules before update on public.polls
  for each row execute function public.enforce_publish_rules();

-- Public voting entry point: the only write path used for anonymous visitors.
create function public.cast_vote(p_slug text, p_option_id uuid, p_token_hash text)
returns text language plpgsql security definer set search_path = public as $$
declare v_poll public.polls;
begin
  select * into v_poll from public.polls where slug = p_slug;
  if not found or v_poll.status = 'draft' then return 'not_found'; end if;
  if v_poll.status = 'closed' then return 'closed'; end if;
  begin
    insert into public.votes(poll_id, option_id, voter_token_hash)
    values (v_poll.id, p_option_id, p_token_hash);
  exception
    when unique_violation then return 'already_voted';
    when foreign_key_violation then return 'invalid_option';
  end;
  return 'ok';
end $$;

-- RLS: enabled with NO policies => anon/authenticated keys can do nothing.
-- All access goes through the server using the service role key.
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.votes enable row level security;
revoke all on public.polls, public.poll_options, public.votes from anon, authenticated;
revoke execute on function public.cast_vote(text, uuid, text) from public, anon, authenticated;
grant execute on function public.cast_vote(text, uuid, text) to service_role;
