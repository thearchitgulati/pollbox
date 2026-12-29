import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { authenticateKey, type AiAuth } from "@/lib/apikeys";
import { authenticateAccessToken, resourceMetadataUrl } from "@/lib/oauth";
import { hasScope } from "@/lib/scopes";
import { setPollSource } from "@/lib/events";
import { appUrl, closePoll, createPoll, getPoll, getResults, publishPoll, publicUrl, updatePoll, type Poll } from "@/lib/polls";
import { PollError } from "@/lib/supabase";
import { descriptionSchema, titleSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const summary = (p: Poll) => ({
  poll_id: p.id,
  title: p.title,
  description: p.description,
  status: p.status,
  options: p.options.map((o) => o.option_text),
  max_choices: p.max_choices,
  public_url: p.status === "draft" ? null : publicUrl(p.slug),
  created_at: p.created_at,
  published_at: p.published_at,
});

/** Runs a tool body and converts thrown errors into MCP error results (never a fake success). */
async function run<T>(fn: () => Promise<T>) {
  try {
    const out = await fn();
    return { content: [{ type: "text" as const, text: JSON.stringify(out, null, 2) }] };
  } catch (e) {
    const msg = e instanceof PollError ? e.message : "Unexpected server error";
    if (!(e instanceof PollError)) console.error(e);
    return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
  }
}

const pollId = z.string().uuid().describe("The poll's UUID");
const options = z.array(z.string()).describe("2-6 unique option labels");
const maxChoices = z.number().int().min(1).max(6).describe("How many options each respondent may select in their single vote. 1 (default) = single choice; higher = multiple choice (checkboxes). Cannot exceed the number of options.");

/** Registers only the tools this key/token is allowed to use, so tools/list reflects its permissions. */
function buildServer({ userId, scopes }: AiAuth, sendIcons: boolean) {
  const server = new McpServer({
    name: "pollbox",
    title: "PollBox",
    version: "0.3.0",
    websiteUrl: appUrl(),
    ...(sendIcons && {
      icons: [
        { src: `${appUrl()}/brand/icon-256.png`, mimeType: "image/png", sizes: ["256x256"] },
        { src: `${appUrl()}/brand/mark.svg`, mimeType: "image/svg+xml", sizes: ["any"] },
      ],
    }),
  });
  const can = (scope: string) => hasScope(scopes, scope);

  if (can("polls:write")) {
    server.registerTool("create_poll", {
      title: "Create poll",
      annotations: { destructiveHint: false },
      description: "Create a new poll in draft status. Returns the poll_id. Call publish_poll afterwards to get a public URL.",
      inputSchema: { title: titleSchema, description: descriptionSchema.optional(), options, max_choices: maxChoices.optional() },
    }, (args) => run(async () => {
      const poll = await createPoll(args, userId);
      await setPollSource(poll.id, "assistant");
      return summary(poll);
    }));

    server.registerTool("update_poll", {
      title: "Edit poll",
      annotations: { destructiveHint: true },
      description: "Update a poll's title, description, options, or max_choices. Options and max_choices can only change while the poll has no votes.",
      inputSchema: { poll_id: pollId, title: titleSchema.optional(), description: descriptionSchema.optional(), options: options.optional(), max_choices: maxChoices.optional() },
    }, ({ poll_id, ...fields }) => run(async () => summary(await updatePoll(poll_id, fields, userId))));
  }

  if (can("polls:publish")) {
    server.registerTool("publish_poll", {
      title: "Publish poll",
      annotations: { destructiveHint: false },
      description: "Publish a draft poll so anyone with the link can vote. Returns the public URL.",
      inputSchema: { poll_id: pollId },
    }, ({ poll_id }) => run(async () => summary(await publishPoll(poll_id, userId))));
  }

  if (can("polls:read")) {
    server.registerTool("get_poll", {
      title: "View poll",
      annotations: { readOnlyHint: true },
      description: "Get a poll's title, description, options, status, public URL and creation date.",
      inputSchema: { poll_id: pollId },
    }, ({ poll_id }) => run(async () => summary(await getPoll(poll_id, userId))));

    server.registerTool("get_poll_results", {
      title: "See results",
      annotations: { readOnlyHint: true },
      description: "Get vote counts and percentages for every option, including zero-vote options. total_votes is the number of respondents; for multiple-choice polls (max_choices > 1) percentages are the share of respondents who picked each option and can add up to more than 100%.",
      inputSchema: { poll_id: pollId },
    }, ({ poll_id }) => run(() => getResults(poll_id, userId)));
  }

  if (can("polls:close")) {
    server.registerTool("close_poll", {
      title: "Close poll",
      annotations: { destructiveHint: true },
      description: "Close a published poll. Closed polls reject all new votes and cannot be reopened.",
      inputSchema: { poll_id: pollId },
    }, ({ poll_id }) => run(async () => summary(await closePoll(poll_id, userId))));
  }

  return server;
}

/**
 * The logo is sent the standard MCP way (serverInfo.icons), except to Claude: it does not display it, and there are
 * open reports of claude.ai failing to connect when it is present (anthropics/claude-ai-mcp#474).
 */
async function wantsIcons(req: Request): Promise<boolean> {
  const body = await req.clone().json().catch(() => null);
  const client = body?.method === "initialize" ? body.params?.clientInfo?.name : undefined;
  return typeof client === "string" && !/claude|anthropic/i.test(`${client} ${req.headers.get("user-agent") ?? ""}`);
}

function unauthorized() {
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized" }, id: null }), {
    status: 401,
    headers: { "content-type": "application/json", "www-authenticate": `Bearer realm="pollbox", resource_metadata="${resourceMetadataUrl()}"` },
  });
}

// Bearer-token API with no cookies, so any origin may call it (needed by browser-based MCP clients).
const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "authorization, content-type, accept, mcp-protocol-version, mcp-session-id, last-event-id",
  "access-control-expose-headers": "www-authenticate, mcp-session-id",
};

function withCors(res: Response): Response {
  for (const [k, v] of Object.entries(CORS_HEADERS)) res.headers.set(k, v);
  return res;
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS_HEADERS });

async function handle(req: Request): Promise<Response> {
  // Accepts a per-user API key (`pb_…`, Claude Code / API clients) or an OAuth access token (claude.ai, ChatGPT).
  const m = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "");
  const auth = m ? (await authenticateKey(m[1])) ?? (await authenticateAccessToken(m[1])) : null;
  if (!auth) return unauthorized();

  // Stateless server: there is no event stream to open and no session to delete. Say so, as the spec allows,
  // rather than holding a serverless function open.
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST, OPTIONS" } });

  // Stateless: a fresh server + transport per request, JSON responses (no SSE needed on serverless).
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await buildServer(auth, await wantsIcons(req)).connect(transport);
  return transport.handleRequest(req);
}

const route = async (req: Request) => withCors(await handle(req));

export { route as GET, route as POST, route as DELETE };
