# PollBox — Create. Share. Decide.

Polls you create by talking to an AI assistant (Anthropic Claude or OpenAI GPT). The assistant calls PollBox's remote MCP server; PollBox stores the poll in Supabase and serves a public voting link. PollBox contains **no AI code and no AI API keys**.

**Live:** https://pollbox-archit-gulati-s-projects.vercel.app · **MCP:** https://pollbox-archit-gulati-s-projects.vercel.app/api/mcp · **Demo poll:** /p/when-should-we-hold-our-weekly-team-meet-36a0bc

Stack: Next.js (App Router) · TypeScript · Tailwind v4 · Supabase Postgres · official MCP TypeScript SDK (Streamable HTTP) · Vercel.

## Setup

1. **Supabase**: create a project, then run `supabase/migrations/0001_init.sql`, `0002_replace_options.sql`, `0003_counts.sql`, `0004_oauth_codes.sql`, `0005_users_keys_voter_data.sql`, `0006_oauth_codes_user_link.sql`, `0007_multiple_choice.sql` in order in the SQL editor.
2. `cp .env.example .env.local` and fill in:

   | Variable | Where it comes from |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page, `anon` key (not used for data access; RLS denies it everything) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Same page, `service_role` key. **Server only.** |
      | `POLLBOX_OAUTH_SECRET` | You generate: `openssl rand -hex 32`. Signs OAuth client ids, codes and tokens, and encrypts stored API keys. Rotating it revokes every OAuth session and makes stored keys unrevealable (users regenerate). |
   | `NEXT_PUBLIC_APP_URL` | Your deployed URL (or `http://localhost:3000`) |

3. `npm install && npm run test:db && npm run seed && npm run dev`
4. Open `/signup` and create an account. The first account claims any polls created before accounts existed (e.g. the seeded demo).

## Deploy (Vercel)

`vercel link`, add the env vars (`vercel env add ...`), then `vercel --prod`. Set `NEXT_PUBLIC_APP_URL` to the production URL.

**Important:** turn off *Vercel Authentication* (Project → Settings → Deployment Protection), otherwise public poll links and the MCP endpoint sit behind a Vercel login. The app has its own protection (per-user API keys / OAuth for MCP, session cookie for the dashboard).

## Connect Claude

MCP endpoint: `https://<your-domain>/api/mcp` (Streamable HTTP, stateless). Two ways to authenticate:

- **OAuth 2.1** (claude.ai and ChatGPT custom connectors): paste the endpoint URL only. You'll be sent to PollBox, sign in to your account, and choose which permissions (scopes) to grant.
- **Personal API key** (Claude Code, API clients): generate it in Dashboard → Connect AI (hidden by default, eye and copy buttons, shows last used). Regenerating revokes the old key and OAuth connections. Send it as `Authorization: Bearer <key>`.

**Scopes** (set per key / per OAuth grant): `polls` = full access (all features, incl. future ones); or any of `polls:read` (get_poll, get_poll_results), `polls:write` (create_poll, update_poll), `polls:publish` (publish_poll), `polls:close` (close_poll). A key only exposes the tools its scopes allow.

- **Claude Code**: 
  `claude mcp add --transport http pollbox https://<your-domain>/api/mcp --header "Authorization: Bearer <your-key>"`
- **Claude Desktop** (config via the `mcp-remote` bridge):
  ```json
  { "mcpServers": { "pollbox": { "command": "npx", "args": ["-y", "mcp-remote", "https://<your-domain>/api/mcp", "--header", "Authorization:${AUTH}"], "env": { "AUTH": "Bearer <your-key>" } } } }
  ```
- **claude.ai / ChatGPT**: Settings → Connectors → add custom connector → URL `https://<your-domain>/api/mcp`, leave auth fields empty. They discover OAuth automatically (RFC 9728 / 8414), register themselves (RFC 7591), and use PKCE.

- **OpenAI GPT (Responses API)**: add a remote MCP tool pointing at the endpoint, passing the token as `authorization`:
  ```js
  tools: [{ type: "mcp", server_label: "pollbox", server_url: "https://<your-domain>/api/mcp", authorization: "<your-key>", require_approval: "never" }]
  ```
  *Not yet tested against OpenAI; the endpoint is standard Streamable HTTP MCP.* 

## Tools

`create_poll`, `update_poll`, `publish_poll`, `get_poll`, `get_poll_results`, `close_poll`. All inputs validated with Zod; errors come back as MCP `isError` results.

## Security model

- RLS is enabled on all tables with no policies; anon/authenticated roles have no grants. All DB access is server-side with the service role key.
- Public voting goes through one narrow `cast_vote` SQL function. Duplicate, closed-poll, draft and wrong-option rules are enforced by DB constraints and triggers (`unique(poll_id, voter_token_hash)`, composite FK, triggers).
- Voter token: random 256-bit value in an HTTP-only, SameSite=Lax (Secure in production) cookie; only a salted SHA-256 hash is stored.
- Accounts: email + scrypt-hashed password; dashboard and `/api/polls*` require an HTTP-only session cookie (only its SHA-256 is stored). Polls are scoped to their owner.
- API keys: stored as SHA-256 (lookup) plus AES-256-GCM ciphertext (so the dashboard can reveal it on demand; never in page HTML).
- Multiple choice: polls have `max_choices` (default 1). Each browser still submits one ballot (`unique(poll_id, voter_token_hash)`); a ballot holds up to `max_choices` options (`vote_choices`, enforced in `cast_vote` and by trigger). With more than one choice the voting page shows checkboxes, and result percentages are the share of voters, so they can total over 100%.
- Votes record respondent name, IP, user-agent and parsed browser/OS/device, visible only to the poll owner. The vote form does not display a notice about this.

## Known limitations

- Cookie-based duplicate prevention is **not** verified identity: clearing cookies or using another browser allows another vote.
- Rate limiting is in-memory, so it is per serverless instance (best effort). The DB constraint is the real guard.
- Open sign-up (no email verification or password reset yet).
- Closed polls can't be reopened. Poll deletion isn't exposed in UI/MCP (FKs cascade if done in SQL).
- OAuth grants are per user with user-chosen scopes. Refresh tokens last 30 days and aren't rotated; regenerating your API key (or rotating `POLLBOX_OAUTH_SECRET` for everyone) revokes them. Access tokens last 1 hour.
- Before accounts existed, the OAuth flow was tested with a scripted client (26 checks) and end to end from the real ChatGPT UI (custom MCP server, OAuth connect, create/publish, results, close; results matched the database). claude.ai is not yet verified: its custom-connector option is disabled on an organisation account unless an owner enables it.

## Demo script

1. Ask Claude: "Create a poll for my team about lunch: Pizza, Sushi, Tacos." 2. "Publish it." 3. Open the URL. 4. Vote from another browser. 5. Check `/dashboard`. 6. "Show me the results." 7. "Close the poll." 8. Reload the URL and confirm voting is disabled.
