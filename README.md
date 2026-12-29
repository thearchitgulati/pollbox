<p><img src="public/brand/logo.svg" alt="PollBox" width="250"></p>

# Ask in chat. Decide together.

Built by [Archit Gulati](https://www.thearchitgulati.com).

Polls you can create from a dashboard **or by chatting with your AI assistant**. PollBox is a remote [MCP](https://modelcontextprotocol.io) server: Claude, ChatGPT or any MCP client calls its tools, PollBox stores the poll and serves a public voting link.

PollBox contains **no AI code and needs no AI API keys**. Your assistant does the thinking; PollBox does the storing and counting.

**Try it:** https://pollbox-plum.vercel.app · **MCP endpoint:** `https://pollbox-plum.vercel.app/api/mcp`

![PollBox home page](docs/images/home.jpg)

| Voting page | Results |
|---|---|
| ![Public voting page with a multiple-choice poll](docs/images/vote.jpg) | ![Owner results view with bars and a respondents table](docs/images/results.jpg) |

*Screenshots show made-up demo data.*

## Features

- Create, edit, publish and close polls from the dashboard or by asking your assistant
- 2 to 6 options, single or multiple choice
- Public voting link, no account needed to vote
- Results with counts and percentages, a filterable respondents table and CSV export
- OAuth 2.1 for connectors, or a personal API key, both with per-permission scopes
- Self-hostable on Supabase and Vercel

## Quick start

1. Create an account at [`/signup`](https://pollbox-plum.vercel.app/signup).
2. Connect your assistant. In Claude Code, with a key from **Dashboard → Connect AI**:

   ```bash
   claude mcp add --transport http pollbox https://pollbox-plum.vercel.app/api/mcp --header "Authorization: Bearer <your-key>"
   ```

   For claude.ai, ChatGPT and other clients, see [Connect your AI](docs/connect-ai.md), with pictures.
3. Ask: *"Create a poll for my team about lunch: pizza, sushi or tacos, and publish it."*
4. Share the link it returns.

## Before you collect votes

For every vote, PollBox records the respondent's **name, browser, operating system and device type** (not their IP address). The poll owner can see and export them. The voting form says so, and respondents can remove their response. If you share polls or run your own instance, you are still responsible for following the privacy laws that apply to you.

PollBox allows one vote per browser, using a cookie, not verified identity. Don't use PollBox for elections or anything where a repeat vote matters. See [Security and limitations](docs/security.md).

## Run your own

You need Node.js 22 or newer and a free Supabase project.

```bash
git clone https://github.com/thearchitgulati/pollbox.git
```

```bash
cd pollbox && npm install && cp .env.example .env.local
```

Then run the database migrations, fill in `.env.local` and start the app with `npm run dev`. The full steps, including deployment, are in the [self-hosting guide](docs/self-hosting.md).

## Documentation

| Guide | What's in it |
|---|---|
| [Self-hosting](docs/self-hosting.md) | Supabase, environment variables, local development, Vercel |
| [Connect your AI](docs/connect-ai.md) | Client setup, permissions and the MCP tools |
| [Architecture](docs/architecture.md) | Code layout, data model, authentication |
| [Security and limitations](docs/security.md) | What is protected, what is stored, what isn't covered |
| [Brand](docs/brand.md) | Logo, colour, type and voice |

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase Postgres · official MCP TypeScript SDK (Streamable HTTP, stateless) · Vercel

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run:

```bash
npx tsc --noEmit
```

```bash
npm run build
```

There is no automated test suite yet. Use your own Supabase project for development, and add schema changes as a new numbered file in `supabase/migrations/`.

## License

MIT, see [LICENSE](LICENSE). The MCP server uses the [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) (MIT License).

---

© 2026 [Archit Gulati](https://www.thearchitgulati.com). Released under the [MIT License](LICENSE).

PollBox is an independent open-source project. It is not affiliated with, endorsed by or sponsored by Anthropic, OpenAI or any other AI provider. Claude is a trademark of Anthropic, and ChatGPT is a trademark of OpenAI.
