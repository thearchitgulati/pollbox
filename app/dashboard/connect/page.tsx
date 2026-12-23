import { currentUser } from "@/lib/auth";
import { getActiveKeyInfo } from "@/lib/apikeys";
import { appUrl } from "@/lib/polls";
import { KeyCard } from "@/components/KeyCard";
import { CopyButton } from "@/components/CopyButton";

export const dynamic = "force-dynamic";

export default async function ConnectPage() {
  const user = (await currentUser())!;
  const key = await getActiveKeyInfo(user.id);
  const mcp = `${appUrl()}/api/mcp`;
  return (
    <>
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">Connect your AI</h1>
      <p className="mb-8 text-sm text-muted">Let your AI assistant create and manage your polls. Polls it creates appear in your dashboard.</p>
      <div className="space-y-6">
        <div className="card space-y-3 p-6">
          <h2 className="font-semibold">MCP endpoint</h2>
          <div className="flex items-center gap-2"><code className="min-w-0 flex-1 break-all rounded-lg bg-surface px-3 py-2 text-sm">{mcp}</code><CopyButton text={mcp} label="Copy" /></div>
          <p className="text-sm text-muted"><b>Any MCP app:</b> add a connector or MCP server with this URL. You'll sign in here and choose permissions. <b>Apps without sign-in, and APIs:</b> use the key below as a bearer token. <a href="/connect" className="font-semibold text-brand underline underline-offset-4">Step-by-step guide with pictures</a>.</p>
        </div>
        <KeyCard initial={key ? { prefix: key.prefix, scopes: key.scopes, created_at: key.created_at, last_used_at: key.last_used_at } : null} />
        <pre className="overflow-x-auto rounded-xl bg-night p-4 text-xs text-white">{`claude mcp add --transport http pollbox ${mcp} \\
  --header "Authorization: Bearer <your key>"`}</pre>
      </div>
    </>
  );
}
