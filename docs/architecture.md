# Architecture

```
Browser (owner)        Browser (respondent)       AI assistant
  | session cookie       | voter cookie             | API key or OAuth token
  v                      v                          v
/dashboard, /api/polls,  /p/[slug], /api/vote       /api/mcp, /oauth/*, /api/oauth/*,
/api/keys                                           /.well-known/*
         \______________________ lib/ (server only) _____________/
                                   | service role key
                                   v
                          Supabase Postgres (RLS on, no policies)
```

All data access happens on the server. Row level security is enabled on every table with no policies, so the public Supabase keys can't read or write anything.

## Directories

| Path | Contents |
|---|---|
| `app/` | Pages and route handlers |
| `components/` | React components |
| `lib/` | Data layer (`polls.ts`), accounts (`auth.ts`), API keys, OAuth, scopes, validation |
| `supabase/migrations/` | SQL, applied by hand in order |
| `scripts/` | Database check and demo seed |

## Data model

| Table | Holds |
|---|---|
| `app_users`, `sessions` | Accounts and dashboard sign-ins |
| `api_keys` | One active key per user, with its scopes |
| `polls`, `poll_options` | Polls (`draft`, `published`, `closed`) and their options |
| `ballots`, `vote_choices` | One ballot per browser per poll, one row per option picked |
| `oauth_used_codes` | Keeps each authorization code single-use |

The database itself enforces the voting rules: only published polls accept ballots, one ballot per browser, no more choices than `max_choices`, closed polls stay closed, and options can't change once votes exist.

## Authentication

- **Dashboard:** `pollbox_session` cookie.
- **MCP:** a bearer token that is either a `pb_` API key or an OAuth access token. Only the tools the token's scopes allow are registered.
- **Voting:** an anonymous `pollbox_voter` cookie. Only a hash of it, salted per poll, is stored.

OAuth is implemented in the app: discovery (RFC 8414 and 9728), dynamic client registration (RFC 7591), authorization code with PKCE, and stateless HMAC-signed tokens.
