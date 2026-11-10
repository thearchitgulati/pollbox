-- Single-use enforcement for OAuth authorization codes (codes themselves are signed, stateless tokens).
create table public.oauth_used_codes (
  jti text primary key,
  expires_at timestamptz not null
);
alter table public.oauth_used_codes enable row level security;
revoke all on public.oauth_used_codes from anon, authenticated;
