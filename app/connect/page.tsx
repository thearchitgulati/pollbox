import type { Metadata } from "next";
import Link from "next/link";
import { Check, Download, Plus, TriangleAlert } from "lucide-react";
import { Logo, Mark } from "@/components/Logo";
import { Credit } from "@/components/Credit";
import { CopyButton } from "@/components/CopyButton";
import { appUrl } from "@/lib/polls";

export const metadata: Metadata = {
  title: "Connect PollBox to your AI app",
  description: "Add PollBox to any AI app that supports MCP, with step-by-step pictures.",
};

/* The panels below are simplified drawings of each app's screens, not screenshots. */
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="img" aria-label={`Illustration: ${title}`} className="rounded-2xl border border-line bg-panel p-4 text-sm shadow-soft">
      <p className="mb-3 border-b border-line pb-2 font-bold">{title}</p>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}
const Field = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="mb-1 text-xs font-semibold text-muted">{label}</p>
    <p className="break-all rounded-lg border border-line px-3 py-2 text-xs">{value}</p>
  </div>
);
/** The thing to click. */
const Click = ({ children }: { children: React.ReactNode }) => <p className="flex w-fit items-center gap-1.5 rounded-lg bg-night px-3 py-2 text-xs font-semibold text-white ring-4 ring-lime">{children}</p>;
const Item = ({ children }: { children: React.ReactNode }) => <p className="rounded-lg bg-surface px-3 py-2 text-xs text-muted">{children}</p>;

function Step({ n, title, text, children }: { n: number; title: string; text: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="grid items-center gap-4 sm:grid-cols-[1fr_1.15fr] sm:gap-8">
      <div>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-lime text-sm font-bold text-on-lime">{n}</span>
        <h3 className="mt-3 text-lg font-bold tracking-tight">{title}</h3>
        <div className="mt-1 text-sm text-muted">{text}</div>
      </div>
      {children}
    </li>
  );
}

function Approve({ n, app }: { n: number; app: string }) {
  return (
    <Step n={n} title="Sign in and approve" text="PollBox opens. Sign in (or create a free account), choose what the assistant may do, then approve.">
      <Panel title={`Connect ${app}`}>
        <p className="rounded-lg border border-ink bg-brand-soft px-3 py-2 text-xs font-semibold">◉ Full access</p>
        <p className="rounded-lg border border-line px-3 py-2 text-xs text-muted">○ Choose permissions</p>
        <Click><Check size={13} />Approve</Click>
      </Panel>
    </Step>
  );
}

export default function ConnectGuide() {
  const mcp = `${appUrl()}/api/mcp`;
  return (
    <div className="mx-auto max-w-3xl px-5">
      <header className="flex items-center justify-between py-5">
        <Logo />
        <Link href="/dashboard" className="btn-primary !py-2 min-h-10">Dashboard</Link>
      </header>

      <main className="pb-16">
        <h1 className="mt-8 text-4xl font-bold tracking-[-0.04em] sm:text-5xl">Connect your AI</h1>
        <p className="mt-3 text-muted">PollBox works over MCP, the open standard AI apps use to connect tools. Add it once, then create polls by asking. You need a PollBox account and this address:</p>
        <div className="card mt-5 flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
          <code className="min-w-0 flex-1 basis-full break-all rounded-xl bg-surface px-4 py-3 text-sm sm:basis-0">{mcp}</code>
          <CopyButton text={mcp} label="Copy address" />
        </div>
        <section className="mt-10">
          <h2 className="text-2xl font-bold tracking-tight">In any MCP app</h2>
          <p className="mt-1 text-sm text-muted">Find the option to add a connector, plugin or MCP server, and enter:</p>
          <dl className="card mt-4 divide-y divide-line text-sm">
            {[
              ["Server URL", mcp],
              ["Transport", "Streamable HTTP"],
              ["Sign-in", "OAuth (registers automatically). Apps without it can send a PollBox key as a bearer token."],
              ["Name", "PollBox"],
              ["Description", "Create polls and see results"],
            ].map(([k, v]) => (
              <div key={k} className="gap-4 px-4 py-3 sm:flex"><dt className="w-32 shrink-0 font-semibold">{k}</dt><dd className={`text-muted ${k === "Server URL" ? "break-all" : ""}`}>{v}</dd></div>
            ))}
            <div className="items-center gap-4 px-4 py-3 sm:flex">
              <dt className="w-32 shrink-0 font-semibold">Icon</dt>
              <dd className="flex items-center gap-3"><Mark size={32} /><a href="/brand/icon-256.png" download="pollbox-icon.png" className="flex items-center gap-1.5 font-semibold text-brand underline"><Download size={15} />Download, if your app asks for one</a></dd>
            </div>
          </dl>
        </section>

        <h2 className="mt-14 text-sm font-semibold text-muted">Step by step</h2>
        <nav aria-label="Choose your app" className="mt-3 flex flex-wrap gap-2">
          <a href="#claude" className="btn-ghost">Claude</a>
          <a href="#chatgpt" className="btn-ghost">ChatGPT</a>
          <a href="#claude-code" className="btn-ghost">Claude Code</a>
          <a href="#other" className="btn-ghost">Other apps</a>
        </nav>

        <section id="claude" className="scroll-mt-6 pt-14">
          <h2 className="text-2xl font-bold tracking-tight">Claude</h2>
          <p className="mt-1 text-sm text-muted">Free, Pro and Max. Free accounts can add one custom connector.</p>
          <ol className="mt-8 space-y-10">
            <Step n={1} title="Open Connectors" text={<>Go to <a className="font-semibold text-brand underline" href="https://claude.ai/customize/connectors">claude.ai/customize/connectors</a>, choose <b>+ Add</b>, then <b>Add custom connector</b>.</>}>
              <Panel title="Connectors">
                <Click><Plus size={13} />Add</Click>
                <Item>Add custom connector</Item>
              </Panel>
            </Step>
            <Step n={2} title="Paste the address" text={<>Paste the PollBox address and choose <b>Continue</b>.</>}>
              <Panel title="Add custom connector">
                <Field label="Remote MCP server URL" value={mcp} />
                <Click>Continue</Click>
              </Panel>
            </Step>
            <Step n={3} title="Keep OAuth, then add" text={<>Name it <b>PollBox</b>. Keep the sign-in method Claude detected (<b>OAuth</b>, automatic registration), choose <b>Add</b>, then <b>Connect</b>.</>}>
              <Panel title="Add custom connector">
                <Field label="Name" value="PollBox" />
                <Field label="Sign-in method" value="OAuth" />
                <Click>Add</Click>
              </Panel>
            </Step>
            <Approve n={4} app="Claude" />
          </ol>
          <p className="card mt-8 p-4 text-sm text-muted"><b className="text-ink">Team or Enterprise?</b> An owner adds it first in Organization settings → Connectors → Add → Custom → Web. Members then open Connectors and choose Connect.</p>
        </section>

        <section id="chatgpt" className="scroll-mt-6 pt-16">
          <h2 className="text-2xl font-bold tracking-tight">ChatGPT</h2>
          <p className="mt-1 text-sm text-muted">Your plan or workspace settings can limit custom servers.</p>
          <ol className="mt-8 space-y-10">
            <Step n={1} title="Open Plugins" text={<>Go to <a className="font-semibold text-brand underline" href="https://chatgpt.com/plugins">chatgpt.com/plugins</a>, choose the <b>+</b> button, then <b>Add custom MCP server</b>.</>}>
              <Panel title="Plugins">
                <Click><Plus size={13} /></Click>
                <Item>Add custom MCP server</Item>
              </Panel>
            </Step>
            <Step n={2} title="Add the icon and name" text={<>Upload the PollBox icon (download it above), then enter the name and description.</>}>
              <Panel title="Add custom MCP server">
                <div className="flex items-center gap-3"><span className="rounded-xl ring-4 ring-lime"><Mark size={44} /></span><span className="text-xs font-semibold">Icon (optional)</span></div>
                <Field label="Name" value="PollBox" />
                <Field label="Description (optional)" value="Create polls and see results" />
              </Panel>
            </Step>
            <Step n={3} title="Paste the address" text={<>Under <b>Connection</b> keep <b>Server URL</b> and paste the address. Keep Authentication on <b>OAuth</b>. Tick <b>I understand and want to continue</b>, then choose <b>Create as a plugin</b>.</>}>
              <Panel title="Connection">
                <Field label="Server URL" value={mcp} />
                <Field label="Authentication" value="OAuth" />
                <p className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900"><TriangleAlert size={13} />☑ I understand and want to continue</p>
                <Click>Create as a plugin</Click>
              </Panel>
            </Step>
            <Approve n={4} app="ChatGPT" />
          </ol>
        </section>

        <section id="claude-code" className="scroll-mt-6 pt-16">
          <h2 className="text-2xl font-bold tracking-tight">Claude Code</h2>
          <p className="mt-1 text-sm text-muted">Generate a key in Dashboard → Connect AI, then run:</p>
          <pre className="mt-4 overflow-x-auto rounded-2xl bg-night p-5 text-xs leading-relaxed text-white">{`claude mcp add --transport http pollbox ${mcp} \\
  --header "Authorization: Bearer <your-key>"`}</pre>
        </section>

        <section id="other" className="scroll-mt-6 pt-16">
          <h2 className="text-2xl font-bold tracking-tight">Other apps</h2>
          <p className="mt-1 text-sm text-muted">Use the same details as above. These menu paths come from each app's documentation; we haven't tried them.</p>
          <dl className="card mt-5 divide-y divide-line text-sm">
            {[
              ["Gemini", "gemini.google.com → Settings → Connected Apps → Custom apps → Add a custom app. US, personal accounts, 18+, English."],
              ["Perplexity", "Plugins → Add custom → Connector → Add MCP connector. Choose OAuth and Streamable HTTP."],
              ["Mistral Vibe (Le Chat)", "Connectors → + Add Connector → Custom MCP Connector. Admins only."],
              ["VS Code Copilot", "Command Palette → MCP: Add Server → HTTP, then authenticate."],
              ["Gemini CLI", "Add it under mcpServers as httpUrl in ~/.gemini/settings.json, then run /mcp auth."],
            ].map(([app, how]) => (
              <div key={app} className="gap-4 p-4 sm:flex"><dt className="w-48 shrink-0 font-semibold">{app}</dt><dd className="text-muted">{how}</dd></div>
            ))}
          </dl>
        </section>

        <section className="card mt-16 p-6">
          <h2 className="font-bold">Then try it</h2>
          <p className="mt-2 text-sm text-muted">“Using PollBox, create a poll for my team about lunch: pizza, sushi or tacos, and publish it.”</p>
        </section>
        <p className="mt-6 text-xs text-muted">The pictures are simplified drawings, not screenshots. Steps checked against each app's documentation in December 2026; menus may have moved since.</p>
      </main>

      <footer className="border-t border-line py-8"><Credit className="text-center" /></footer>
    </div>
  );
}
