# Self-hosting PollBox

## You need

- Node.js 22 or newer
- A [Supabase](https://supabase.com) project
- A [Vercel](https://vercel.com) account, or any host that runs Next.js, if you want it online

## 1. Create the database

In the Supabase SQL editor, run each file in `supabase/migrations/` once, **in this order**:

1. `0001_init.sql`
2. `0002_replace_options.sql`
3. `0003_counts.sql`
4. `0004_oauth_codes.sql`
5. `0005_users_keys_voter_data.sql`
6. `0006_oauth_codes_user_link.sql`
7. `0007_multiple_choice.sql`

> **Warning:** `0006` deletes all application data (accounts, keys, polls and votes). It is harmless on a new, empty database. Never run it again on one that is in use.

## 2. Set the environment variables

```bash
cp .env.example .env.local
```

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The `anon` key. Not used for data access. |
| `SUPABASE_SERVICE_ROLE_KEY` | The `service_role` key. **Server only. Never expose or commit it.** |
| `POLLBOX_OAUTH_SECRET` | Generate with `openssl rand -hex 32`. Signs OAuth tokens and encrypts stored API keys. |
| `NEXT_PUBLIC_APP_URL` | The public URL of your instance, or `http://localhost:3000`. No trailing slash. |

Changing `POLLBOX_OAUTH_SECRET` later disconnects every OAuth client, and users have to regenerate their API keys.

## 3. Run it locally

```bash
npm install
```

```bash
npm run test:db
```

```bash
npm run dev
```

Open http://localhost:3000/signup and create an account.

Optionally, `npm run seed` creates one sample poll. The **first account ever created** takes ownership of polls that have no owner, so seed before you sign up, and sign up on a new public instance before anyone else does.

## 4. Deploy to Vercel

1. Link the project with `vercel link`.
2. Add the variables above with `vercel env add`, using your production URL for `NEXT_PUBLIC_APP_URL`.
3. Deploy with `vercel --prod`.
4. In **Project → Settings → Deployment Protection**, turn off *Vercel Authentication*. Otherwise voting links and the MCP endpoint sit behind a Vercel login.

`NEXT_PUBLIC_APP_URL` must match the domain people actually use: voting links and OAuth metadata are built from it. Redeploy after changing it.

**Sign-up is open.** Anyone who can reach your instance can create an account and store data in your database.

## Upgrading

Migrations are not applied automatically. When you pull new code, run any new files in `supabase/migrations/` **before** deploying.

## Troubleshooting

| Symptom | Check |
|---|---|
| "Supabase environment variables are not configured" | The Supabase URL and service role key are set where the server runs |
| `npm run test:db` marks a table with ✗ | All seven migrations ran, in order |
| Voting links point to `localhost` | `NEXT_PUBLIC_APP_URL` is set on the host, then redeploy |
| A connector can't sign in | The instance is reachable over public HTTPS and `NEXT_PUBLIC_APP_URL` matches it |
