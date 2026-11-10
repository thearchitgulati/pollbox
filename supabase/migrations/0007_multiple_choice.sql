-- Multiple-choice polls. A voter submits ONE ballot (still once per browser) that can pick several options.
--   polls.max_choices         how many options a voter may select (1 = single choice, today's behaviour)
--   ballots                   one row per voter: identity/audit data (name, ip, device)
--   vote_choices              one row per option picked on a ballot
-- Replaces the old `votes` table; existing votes are migrated as single-choice ballots.

alter table public.polls add column max_choices integer not null default 1 check (max_choices between 1 and 6);

create table public.ballots (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  voter_token_hash text not null,
  voter_name text check (voter_name is null or char_length(btrim(voter_name)) between 1 and 80),
  ip_address inet,
  user_agent text,
  browser text,
  os text,
  device_type text check (device_type is null or device_type in ('desktop','mobile','tablet','other')),
  created_at timestamptz not null default now(),
  unique (poll_id, voter_token_hash),   -- one ballot per browser per poll
  unique (id, poll_id)                  -- target for the composite FK from vote_choices
);
create index ballots_poll_idx on public.ballots(poll_id);

create table public.vote_choices (
  ballot_id uuid not null,
  poll_id uuid not null,
  option_id uuid not null,
  primary key (ballot_id, option_id),
  foreign key (ballot_id, poll_id) references public.ballots(id, poll_id) on delete cascade,
  foreign key (option_id, poll_id) references public.poll_options(id, poll_id) on delete cascade  -- option must belong to the same poll
);
create index vote_choices_option_idx on public.vote_choices(option_id);
create index vote_choices_poll_idx on public.vote_choices(poll_id);

-- Carry over existing votes as single-choice ballots.
insert into public.ballots (id, poll_id, voter_token_hash, voter_name, ip_address, user_agent, browser, os, device_type, created_at)
  select id, poll_id, voter_token_hash, voter_name, ip_address, user_agent, browser, os, device_type, created_at from public.votes;
insert into public.vote_choices (ballot_id, poll_id, option_id)
  select id, poll_id, option_id from public.votes;

drop function public.cast_vote(text, uuid, text, text, inet, text, text, text, text);
drop table public.votes;
drop function if exists public.enforce_vote_allowed();

-- Defense in depth: ballots are only accepted for published polls.
create function public.enforce_ballot_allowed() returns trigger language plpgsql as $$
declare s text;
begin
  select status into s from public.polls where id = new.poll_id;
  if s is distinct from 'published' then
    raise exception 'Poll is not open for voting' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger ballots_allowed before insert on public.ballots
  for each row execute function public.enforce_ballot_allowed();

-- Defense in depth: a ballot can never hold more choices than the poll allows.
create function public.enforce_max_choices() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.vote_choices where ballot_id = new.ballot_id)
     >= (select max_choices from public.polls where id = new.poll_id) then
    raise exception 'Too many options selected for this poll' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger vote_choices_max before insert on public.vote_choices
  for each row execute function public.enforce_max_choices();

-- Public voting entry point. Returns: ok | not_found | closed | already_voted | invalid_option | invalid_selection
create function public.cast_vote(
  p_slug text, p_option_ids uuid[], p_token_hash text,
  p_voter_name text, p_ip inet, p_user_agent text, p_browser text, p_os text, p_device_type text
) returns text language plpgsql security definer set search_path = public as $$
declare
  v_poll public.polls;
  v_options uuid[];
  v_ballot uuid;
begin
  select * into v_poll from public.polls where slug = p_slug;
  if not found or v_poll.status = 'draft' then return 'not_found'; end if;
  if v_poll.status = 'closed' then return 'closed'; end if;

  select coalesce(array_agg(distinct o), '{}') into v_options from unnest(p_option_ids) as o;
  if cardinality(v_options) < 1 or cardinality(v_options) > v_poll.max_choices then return 'invalid_selection'; end if;

  begin
    insert into public.ballots(poll_id, voter_token_hash, voter_name, ip_address, user_agent, browser, os, device_type)
    values (v_poll.id, p_token_hash, p_voter_name, p_ip, p_user_agent, p_browser, p_os, p_device_type)
    returning id into v_ballot;
    insert into public.vote_choices(ballot_id, poll_id, option_id)
      select v_ballot, v_poll.id, o from unnest(v_options) as o;
  exception
    when unique_violation then return 'already_voted';
    when foreign_key_violation then return 'invalid_option';
  end;
  return 'ok';
end $$;

-- Options can't change once anyone has voted.
create or replace function public.replace_poll_options(p_poll_id uuid, p_options text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.ballots where poll_id = p_poll_id) then
    raise exception 'Options cannot be changed after votes exist' using errcode = 'check_violation';
  end if;
  if coalesce(array_length(p_options, 1), 0) not between 2 and 6 then
    raise exception 'A poll needs between 2 and 6 options' using errcode = 'check_violation';
  end if;
  delete from public.poll_options where poll_id = p_poll_id;
  insert into public.poll_options(poll_id, option_text, position)
    select p_poll_id, t.o, t.i - 1 from unnest(p_options) with ordinality as t(o, i);
end $$;

-- Aggregations: option counts = ballots that picked the option; poll totals = number of voters.
create or replace function public.option_vote_counts(p_poll_id uuid)
returns table(option_id uuid, vote_count bigint) language sql stable security definer set search_path = public as $$
  select o.id, count(c.ballot_id) from public.poll_options o
  left join public.vote_choices c on c.option_id = o.id
  where o.poll_id = p_poll_id group by o.id
$$;
create or replace function public.poll_vote_totals()
returns table(poll_id uuid, vote_count bigint) language sql stable security definer set search_path = public as $$
  select poll_id, count(*) from public.ballots group by poll_id
$$;

alter table public.ballots enable row level security;
alter table public.vote_choices enable row level security;
revoke all on public.ballots, public.vote_choices from anon, authenticated;
revoke execute on function public.cast_vote(text, uuid[], text, text, inet, text, text, text, text) from public, anon, authenticated;
grant execute on function public.cast_vote(text, uuid[], text, text, inet, text, text, text, text) to service_role;
