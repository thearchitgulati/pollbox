# PollBox

Polls you can create from a dashboard **or by chatting with an AI assistant** (Claude / ChatGPT) over a remote MCP server. PollBox contains no AI code and no AI API keys: the assistant calls its tools, PollBox stores the poll and serves a public voting link.

- **Production:** https://pollbox-plum.vercel.app (MCP endpoint: `/api/mcp`). `NEXT_PUBLIC_APP_URL` must match this domain, because poll links and OAuth metadata are built from it.
- **Stack:** Next.js 16 (App Router) · TypeScript · Tailwind v4 · Supabase Postgres · official MCP TypeScript SDK (Streamable HTTP, stateless) · Vercel.

## Commands

```bash
npm run dev            # local dev server (uses .env.local, same Supabase project as production)
npm run build          # production build (also type-checks)
npx tsc --noEmit       # type-check only
npm run test:db        # check all tables exist
npm run seed           # create the shared demo poll (owner-less; claimed by the first account that signs up)
```

Env vars (`.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (unused, RLS denies it everything), `SUPABASE_SERVICE_ROLE_KEY` (server only), `POLLBOX_OAUTH_SECRET` (signs OAuth tokens **and** encrypts stored API keys), `NEXT_PUBLIC_APP_URL`.

## Architecture

```
Browser (owner)        Browser (respondent)        AI assistant (Claude / ChatGPT / API client)
  │ session cookie        │ voter cookie                │ Bearer: pb_… API key  OR  OAuth access token
  ▼                       ▼                             ▼
/dashboard/*  +  /api/polls*  /api/keys*      /p/[slug]  +  /api/vote       /api/mcp   (+ /oauth/authorize, /api/oauth/*, /.well-known/*)
          └───────────────────────────── lib/* (server only) ─────────────────────────────┘
                                                │ service-role client (lib/supabase.ts → db())
                                                ▼
                                      Supabase Postgres (RLS on, no policies)
```

All data access is server-side with the **service role key**. RLS is enabled on every table with no policies, so anon/authenticated keys can do nothing. Public voting goes through one SQL function, `cast_vote()`.

### Directories
- `app/` pages and route handlers. `app/dashboard/*` (owner UI, guarded in `layout.tsx`), `app/p/[slug]` (public voting), `app/login`, `app/signup`, `app/oauth/authorize` (consent), `app/api/*`, `app/.well-known/*` (OAuth metadata).
- `components/` UI. Client components that matter: `VoteForm`, `PollForm`, `KeyCard`, `ScopePicker`, `VotersTable`, `MobileNav`, `LocalTime`.
- `lib/` all logic (below). `supabase/migrations/` SQL, run **manually** in the Supabase SQL editor, in order (0001–0008). `scripts/` seed and DB check. `local/` is git-ignored: one-off scripts and generated credentials.

### Key modules (`lib/`)
| File | Role |
|---|---|
| `polls.ts` | Data layer. Every owner-facing function takes `ownerId` and filters on it: another user's poll looks like `not_found`. Also `castVote`, `getVotedOptions`, `getVoteTotal`, `listVotes`, `getResults`. |
| `auth.ts` | Users (scrypt password hashes), DB-backed sessions (cookie `pollbox_session`, only its SHA-256 stored, 7 days), `currentUser()`. |
| `apikeys.ts` | Per-user AI key: `pb_…`, stored as SHA-256 (lookup) + AES-256-GCM ciphertext (reveal on demand). `generateKey` rotates atomically via `rotate_api_key()`. `last_used_at` is written at most once a minute. |
| `oauth.ts` | OAuth 2.1 helpers. Stateless HMAC-signed tokens (client id, code, access, refresh). `authenticateAccessToken`, `userStillAllowed`. |
| `scopes.ts` | `polls` (full access) or any of `polls:read`, `polls:write`, `polls:publish`, `polls:close`. Client-safe. |
| `validation.ts` | Zod schemas (poll, options, `max_choices`, signup, voter name). |
| `voter.ts`, `useragent.ts` | Voter cookie token + salted hash; tiny user-agent parser (browser/OS/device). |
| `client.ts` | `api()` fetch wrapper for the dashboard: redirects to sign-in on 401, readable error on network failure. |
| `ratelimit.ts` | In-memory limiter (per serverless instance, best effort). The DB constraints are the real guards. |

### Data model
- `app_users` (email, password_hash, `ai_revoked_before`), `sessions`, `api_keys` (one active per user, `scopes[]`, `last_used_at`, `revoked_at`).
- `polls` (status `draft`/`published`/`closed`, `owner_id`, `max_choices` 1–6, `is_demo`), `poll_options` (2–6 per poll).
- `ballots` (one per respondent per poll: `unique(poll_id, voter_token_hash)`, plus name, user-agent, browser, OS, device type) and `vote_choices` (one row per option picked; composite FK forces the option to belong to the poll).
- `oauth_used_codes` (single-use marker per authorization code, linked to `user_id`, client name and scope).
- Enforced in the DB: ≥2 options to publish, closed polls can't be reopened, only published polls accept ballots, a ballot never exceeds `max_choices`, options can't change once ballots exist.

### Auth surfaces (three separate ones)
1. **Dashboard:** `pollbox_session` cookie → `currentUser()`.
2. **MCP:** `Authorization: Bearer` is either a `pb_…` key (`authenticateKey`) or an OAuth access token (`authenticateAccessToken`). The server registers **only the tools the scopes allow**, so `tools/list` reflects permissions.
3. **Public voting:** `pollbox_voter` cookie (random 256-bit, only a poll-salted hash stored). Cookie-based, so clearing cookies allows another vote; this is a known, accepted limitation.

Regenerating a key revokes the old key and sets `ai_revoked_before`, which invalidates every OAuth token issued before that moment.

## User flows

**Owner**
1. `/signup` (or `/login`) → `/dashboard`. The first account claims any owner-less polls.
2. Create a poll in the dashboard (title, description, 2–6 options, "options per vote") **or** connect an AI:
   - *claude.ai / ChatGPT:* add a custom connector with the MCP URL → redirected to `/oauth/authorize` → sign in → pick scopes → Approve → connector registers itself (RFC 7591), uses PKCE, gets tokens.
   - *Claude Code / API:* Dashboard → **Connect AI** → generate a key (pick scopes; hidden by default with eye and copy buttons; shows last used; regenerate revokes the old one) → send it as a bearer token.
3. The AI (or the dashboard) creates the poll as a draft → publish → the respondent link is `<APP_URL>/p/<title-slug>-<6 hex>`.
4. Share the link. Watch results in the dashboard: bars per option, a filterable respondents table (name search, option, date range; shown in the viewer's local time) and CSV export.
5. Close the poll (cannot be reopened). Options and `max_choices` lock after the first ballot.

**Respondent** (no account)
1. Open `/p/<slug>`. Draft or unknown slug → "Poll not found".
2. Pick one option (radio) or up to `max_choices` (checkboxes), enter a name, submit. Name and device are recorded and visible only to the poll owner; IP addresses are not stored (the `ip_address` column is unused). The form shows a notice saying so, and the respondent can remove their response (`DELETE /api/vote`).
3. After voting, or on any return visit: poll title, all options with their choice(s) marked, a one-vote-per-user banner (returning visits only), and "N votes total" only at 10+ ballots. No counts or percentages. Closed polls show the same read-only view with a closed badge.

**MCP tools** (scope-gated): `create_poll`, `update_poll` (write) · `publish_poll` (publish) · `get_poll`, `get_poll_results` (read) · `close_poll` (close). For multiple-choice polls, results are per respondent, so percentages can total over 100%.

## Conventions and gotchas
- **Metrics:** `/dashboard/metrics` is admin-only (`ADMIN_USER_IDS`); calculations are in `lib/metrics-summary.ts`. Vercel Web Analytics is wrapped by `components/SiteAnalytics.tsx`, which redacts poll slugs and ids.
- **Tracking:** `lib/events.ts` (migration 0008) records poll source and link opens, with no personal data. Queries are in `supabase/metrics.sql`. Tracking failures are only logged.
- **Wording:** the dashboard says "respondent", not "voter". Internal names (`voter_name`, `voter_token_hash`) are unchanged.
- **Times:** show every timestamp through `components/LocalTime.tsx` (browser's local time zone; the server only knows UTC).
- **Migrations are manual.** `0006` **truncates all data** and must be run only once. `0007` replaces `votes` with `ballots` + `vote_choices`. After adding a migration, say it must be run before deploying.
- Rotating `POLLBOX_OAUTH_SECRET` revokes all OAuth sessions and makes stored API keys unrevealable (users regenerate).
- `NEXT_PUBLIC_APP_URL` controls generated links and OAuth metadata; keep it equal to the production domain.
- Demo data: polls with `is_demo = true`. The three demo accounts use `@example.com` addresses and documentation-range IPs (`192.0.2.x`, `198.51.100.x`, `203.0.113.x`), so no real person's data appears. Their loader and credentials live in `local/` (git-ignored).
- **Keep all files you create inside this repo** (scripts and output in `local/`), never `/tmp` or the scratchpad. Commit and push only when asked.
- Local dev connects to the **production** database. Be careful with writes.
