-- Per-user accounts, AI API keys, poll ownership and voter audit data.
-- RLS is enabled with NO policies (same model as the other tables): all access is server-side via the service role.

create table public.app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) between 3 and 254),
  password_hash text not null,
  ai_revoked_before timestamptz,          -- OAuth tokens issued before this are rejected (set when the key is regenerated)
  created_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  token_hash text not null unique,        -- sha256 of the cookie value
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user_idx on public.sessions(user_id);

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  key_hash text not null unique,          -- sha256 of the key; used to authenticate MCP calls
  key_encrypted text not null,            -- AES-256-GCM, so the dashboard can reveal it behind the eye button
  key_prefix text not null,               -- non-secret display prefix
  scopes text[] not null check (cardinality(scopes) > 0),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create unique index api_keys_one_active_per_user on public.api_keys(user_id) where revoked_at is null;

-- Atomically revoke the user's current key (and their OAuth tokens) and issue a new one.
create function public.rotate_api_key(p_user_id uuid, p_key_hash text, p_key_encrypted text, p_key_prefix text, p_scopes text[])
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  update public.api_keys set revoked_at = now() where user_id = p_user_id and revoked_at is null;
  if found then
    update public.app_users set ai_revoked_before = now() where id = p_user_id;
  end if;
  insert into public.api_keys(user_id, key_hash, key_encrypted, key_prefix, scopes)
  values (p_user_id, p_key_hash, p_key_encrypted, p_key_prefix, p_scopes) returning id into v_id;
  return v_id;
end $$;

-- Poll ownership (nullable: polls created before accounts existed are claimed by the first user to sign up).
alter table public.polls add column owner_id uuid references public.app_users(id) on delete cascade;
create index polls_owner_idx on public.polls(owner_id);

-- Voter audit data (nullable for votes cast before this migration).
alter table public.votes
  add column voter_name text check (voter_name is null or char_length(btrim(voter_name)) between 1 and 80),
  add column ip_address inet,
  add column user_agent text,
  add column browser text,
  add column os text,
  add column device_type text check (device_type is null or device_type in ('desktop','mobile','tablet','other'));
create index votes_option_idx on public.votes(option_id);

drop function public.cast_vote(text, uuid, text);
create function public.cast_vote(
  p_slug text, p_option_id uuid, p_token_hash text,
  p_voter_name text, p_ip inet, p_user_agent text, p_browser text, p_os text, p_device_type text
) returns text language plpgsql security definer set search_path = public as $$
declare v_poll public.polls;
begin
  select * into v_poll from public.polls where slug = p_slug;
  if not found or v_poll.status = 'draft' then return 'not_found'; end if;
  if v_poll.status = 'closed' then return 'closed'; end if;
  begin
    insert into public.votes(poll_id, option_id, voter_token_hash, voter_name, ip_address, user_agent, browser, os, device_type)
    values (v_poll.id, p_option_id, p_token_hash, p_voter_name, p_ip, p_user_agent, p_browser, p_os, p_device_type);
  exception
    when unique_violation then return 'already_voted';
    when foreign_key_violation then return 'invalid_option';
  end;
  return 'ok';
end $$;

alter table public.app_users enable row level security;
alter table public.sessions enable row level security;
alter table public.api_keys enable row level security;
revoke all on public.app_users, public.sessions, public.api_keys from anon, authenticated;
revoke execute on function public.rotate_api_key(uuid, text, text, text, text[]) from public, anon, authenticated;
grant execute on function public.rotate_api_key(uuid, text, text, text, text[]) to service_role;
revoke execute on function public.cast_vote(text, uuid, text, text, inet, text, text, text, text) from public, anon, authenticated;
grant execute on function public.cast_vote(text, uuid, text, text, inet, text, text, text, text) to service_role;
