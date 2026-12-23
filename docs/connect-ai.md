# Connect your AI

MCP endpoint: `https://<your-domain>/api/mcp` (Streamable HTTP, stateless). The hosted instance is `https://pollbox-plum.vercel.app/api/mcp`.

Create a PollBox account first. There are two ways to authenticate:

| Method | Use it for | How |
|---|---|---|
| OAuth 2.1 | Any MCP app with sign-in, such as Claude or ChatGPT | Paste the endpoint URL, sign in, choose permissions |
| API key | Claude Code, Claude Desktop, API clients | Generate it in **Dashboard → Connect AI** and send it as a bearer token |

A version of this guide with the address filled in is on the website: [pollbox-plum.vercel.app/connect](https://pollbox-plum.vercel.app/connect).

The pictures are simplified drawings, not screenshots. Menus may have moved since December 2026. You need a PollBox account, and the server has to be reachable over public HTTPS, so `localhost` won't work with claude.ai or ChatGPT.

## In any MCP app

Find the option to add a connector, plugin or MCP server, and enter:

| Setting | Value |
|---|---|
| Server URL | `https://pollbox-plum.vercel.app/api/mcp` |
| Transport | Streamable HTTP |
| Sign-in | OAuth (registers automatically). Apps without it can send a PollBox key as a bearer token. |
| Name | PollBox |
| Icon, if asked | [icon-256.png](../public/brand/icon-256.png) |

The steps for particular apps follow.

## Claude

![Adding PollBox to Claude in four steps](images/connect-claude.jpg)

1. Go to [claude.ai/customize/connectors](https://claude.ai/customize/connectors), choose **+ Add**, then **Add custom connector**.
2. Paste the endpoint address and choose **Continue**.
3. Name it PollBox, keep the detected sign-in method (**OAuth**, automatic registration), choose **Add**, then **Connect**.
4. Sign in to PollBox, choose permissions and approve.

On Team and Enterprise, an owner first adds it under **Organization settings → Connectors → Add → Custom → Web**. Free accounts can add one custom connector.

## ChatGPT

![Adding PollBox to ChatGPT in four steps](images/connect-chatgpt.jpg)

1. Go to [chatgpt.com/plugins](https://chatgpt.com/plugins), choose **+**, then **Add custom MCP server**.
2. Upload the icon ([icon-256.png](../public/brand/icon-256.png)), then enter the name and a short description.
3. Under **Connection** keep **Server URL** and paste the address. Keep **OAuth**, tick **I understand and want to continue**, then choose **Create as a plugin**.
4. Sign in to PollBox, choose permissions and approve.

Your plan or workspace settings can limit custom servers.

## Logo

PollBox sends its logo the standard MCP way (`serverInfo.icons`). Whether it appears is up to the app:

- **Apps with an icon field** (ChatGPT): upload the icon when adding the server. To change it, remove PollBox and add it again.
- **Claude** shows the icon of the address's main domain, so anything on `vercel.app` gets that domain's icon; only a domain of your own changes this. PollBox does not send Claude the logo, because of open reports that it can break connecting ([#474](https://github.com/anthropics/claude-ai-mcp/issues/474), [#152](https://github.com/anthropics/claude-ai-mcp/issues/152)).
- **Other apps** may or may not use it; none has been checked.

## Other apps

Any app that can add a remote MCP server with OAuth should work: paste the same address and approve. These steps come from each app's documentation and **have not been tried with PollBox**.

| App | Where to add it |
|---|---|
| Gemini | gemini.google.com → Settings → Connected Apps → Custom apps → Add a custom app (US, personal accounts, 18+, English) |
| Perplexity | Plugins → Add custom → Connector → Add MCP connector (OAuth, Streamable HTTP) |
| Mistral Vibe (Le Chat) | Connectors → + Add Connector → Custom MCP Connector (admins only) |
| VS Code Copilot | Command Palette → MCP: Add Server → HTTP, then authenticate |
| Gemini CLI | `mcpServers` with `httpUrl` in `~/.gemini/settings.json`, then `/mcp auth` |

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

The claude.ai and ChatGPT connectors have been tested end to end. The Responses API has not yet been verified.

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
