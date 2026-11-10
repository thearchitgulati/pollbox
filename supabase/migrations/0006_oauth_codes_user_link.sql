-- DESTRUCTIVE: wipes ALL application data (accounts, sessions, API keys, polls, options, votes, OAuth codes).
-- Table structures and functions are kept. Run this migration ONCE; re-running it deletes everything again.
truncate table
  public.votes,
  public.poll_options,
  public.polls,
  public.api_keys,
  public.sessions,
  public.oauth_used_codes,
  public.app_users
restart identity cascade;

-- Link OAuth authorization codes to the user who approved them, and keep them as an audit trail.
alter table public.oauth_used_codes
  add column user_id uuid references public.app_users(id) on delete cascade,
  add column client_name text,
  add column scope text,
  add column created_at timestamptz not null default now();
create index oauth_used_codes_user_idx on public.oauth_used_codes(user_id);
-- Rows from before this migration keep user_id = null (they were issued before accounts could be linked).
