import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { safeEqual } from "@/lib/auth";
import { resourceMetadataUrl, validAccessToken } from "@/lib/oauth";
import { closePoll, createPoll, getPoll, getResults, publishPoll, publicUrl, updatePoll, type Poll } from "@/lib/polls";
import { PollError } from "@/lib/supabase";
import { descriptionSchema, titleSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const summary = (p: Poll) => ({
  poll_id: p.id,
  title: p.title,
  description: p.description,
  status: p.status,
  options: p.options.map((o) => o.option_text),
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

function buildServer() {
  const server = new McpServer({ name: "pollbox", version: "0.1.0" });

  server.registerTool("create_poll", {
    description: "Create a new poll in draft status. Returns the poll_id. Call publish_poll afterwards to get a public URL.",
    inputSchema: { title: titleSchema, description: descriptionSchema.optional(), options },
  }, (args) => run(async () => summary(await createPoll(args))));

  server.registerTool("update_poll", {
    description: "Update a poll's title, description, or options. Options can only change while the poll has no votes.",
    inputSchema: { poll_id: pollId, title: titleSchema.optional(), description: descriptionSchema.optional(), options: options.optional() },
  }, ({ poll_id, ...fields }) => run(async () => summary(await updatePoll(poll_id, fields))));

  server.registerTool("publish_poll", {
    description: "Publish a draft poll so anyone with the link can vote. Returns the public URL.",
    inputSchema: { poll_id: pollId },
  }, ({ poll_id }) => run(async () => summary(await publishPoll(poll_id))));

  server.registerTool("get_poll", {
    description: "Get a poll's title, description, options, status, public URL and creation date.",
    inputSchema: { poll_id: pollId },
  }, ({ poll_id }) => run(async () => summary(await getPoll(poll_id))));

  server.registerTool("get_poll_results", {
    description: "Get actual vote counts and percentages for every option, including zero-vote options.",
    inputSchema: { poll_id: pollId },
  }, ({ poll_id }) => run(() => getResults(poll_id)));

  server.registerTool("close_poll", {
    description: "Close a published poll. Closed polls reject all new votes and cannot be reopened.",
    inputSchema: { poll_id: pollId },
  }, ({ poll_id }) => run(async () => summary(await closePoll(poll_id))));

  return server;
}

function unauthorized() {
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized" }, id: null }), {
    status: 401,
    headers: { "content-type": "application/json", "www-authenticate": `Bearer realm="pollbox", resource_metadata="${resourceMetadataUrl()}"` },
  });
}

async function handle(req: Request): Promise<Response> {
  // Accepts either the static bearer token (Claude Code, API clients) or an OAuth access token (claude.ai, ChatGPT).
  const staticToken = process.env.POLLBOX_MCP_TOKEN;
  const m = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "");
  const ok = !!m && ((!!staticToken && safeEqual(m[1], staticToken)) || validAccessToken(m[1]));
  if (!ok) return unauthorized();

  // Stateless: a fresh server + transport per request, JSON responses (no SSE needed on serverless).
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await buildServer().connect(transport);
  return transport.handleRequest(req);
}

export { handle as GET, handle as POST, handle as DELETE };
