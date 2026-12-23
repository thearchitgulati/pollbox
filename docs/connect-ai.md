# Connect your AI

MCP endpoint: `https://<your-domain>/api/mcp` (Streamable HTTP, stateless). The hosted instance is `https://pollbox-plum.vercel.app/api/mcp`.

Create a PollBox account first. There are two ways to authenticate:

| Method | Use it for | How |
|---|---|---|
| OAuth 2.1 | claude.ai and ChatGPT connectors | Paste the endpoint URL, sign in, choose permissions |
| API key | Claude Code, Claude Desktop, API clients | Generate it in **Dashboard → Connect AI** and send it as a bearer token |

## claude.ai and ChatGPT

In the app's connector settings, add a custom connector with the endpoint URL and leave the authentication fields empty. You are sent to PollBox to sign in and approve. Menu names, and whether custom connectors are available, depend on your plan and organisation settings.

The server has to be reachable over public HTTPS, so `localhost` won't work here.

## Claude Code

```bash
claude mcp add --transport http pollbox https://<your-domain>/api/mcp --header "Authorization: Bearer <your-key>"
```

## Claude Desktop

Add this to the Claude Desktop config file. It uses the `mcp-remote` bridge.

```json
{
  "mcpServers": {
    "pollbox": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://<your-domain>/api/mcp", "--header", "Authorization:${AUTH}"],
      "env": { "AUTH": "Bearer <your-key>" }
    }
  }
}
```

## OpenAI Responses API

```js
tools: [{ type: "mcp", server_label: "pollbox", server_url: "https://<your-domain>/api/mcp", authorization: "<your-key>", require_approval: "never" }]
```

`require_approval: "never"` lets the model publish and close polls without asking you. Remove it to approve each call.

## What has been tested

The ChatGPT connector has been tested end to end (connect, create, publish, results, close). The claude.ai connector and the Responses API have not yet been verified.

## Permissions

Each key or connection gets only the permissions you choose, and only sees the matching tools.

| Scope | Tools |
|---|---|
| `polls` | Everything, including tools added later |
| `polls:read` | `get_poll`, `get_poll_results` |
| `polls:write` | `create_poll`, `update_poll` |
| `polls:publish` | `publish_poll` |
| `polls:close` | `close_poll` |

## Tools

| Tool | What it does |
|---|---|
| `create_poll` | Creates a draft. `title`, `options` (2 to 6), optional `description` and `max_choices` |
| `update_poll` | Edits a poll. Options and `max_choices` lock after the first vote |
| `publish_poll` | Makes the poll public and returns the voting link |
| `get_poll` | Returns the poll's details, status and link |
| `get_poll_results` | Counts and percentages per option. With multiple choice, percentages can total over 100% |
| `close_poll` | Stops voting. A closed poll can't be reopened |

There is no tool that lists your polls, so ask your assistant about a poll it created in the same conversation, or give it the poll ID.

## Revoking access

Regenerating your API key revokes the old key and disconnects OAuth apps. If you have **never generated a key**, the first one you generate does not disconnect OAuth apps: generate one, then regenerate it.
