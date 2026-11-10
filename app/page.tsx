import Link from "next/link";
import { MessageSquare, Link2, BarChart3 } from "lucide-react";
import { Logo } from "@/components/Logo";

const benefits = [
  { icon: MessageSquare, title: "Create in plain English", text: "Tell Claude what you want to ask. PollBox builds and stores the poll." },
  { icon: Link2, title: "Share one link", text: "Publish and get a public URL anyone can open. No sign-up needed to vote." },
  { icon: BarChart3, title: "Real results", text: "Counts and percentages come straight from the database, never estimated." },
];

export default function Landing() {
  return (
    <div>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <Link href="/dashboard" className="btn-ghost">Dashboard</Link>
      </header>

      <section className="mx-auto max-w-3xl px-5 pb-16 pt-14 text-center sm:pt-20">
        <p className="mb-4 text-sm font-medium text-brand">Create. Share. Decide.</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Turn questions into decisions.</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted">Create polls with Claude. Share with anyone. See what people think.</p>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted">Works with Anthropic Claude and OpenAI GPT through the open Model Context Protocol.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/polls/new" className="btn-primary !px-6 !py-3">Create your first poll</Link>
          <a href="#how" className="btn-ghost !px-6 !py-3">See how it works</a>
        </div>
      </section>

      <section className="mx-auto max-w-md px-5 pb-20">
        <div className="card p-6">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Example poll</p>
          <h2 className="mt-2 font-semibold">When should we hold our weekly team meeting?</h2>
          <ul className="mt-4 space-y-2.5">
            {["Monday", "Tuesday", "Wednesday", "Thursday"].map((d) => (
              <li key={d} className="flex items-center gap-3 rounded-xl border border-line p-3 text-sm"><span className="h-4 w-4 rounded-full border border-line" />{d}</li>
            ))}
          </ul>
          <div className="btn-primary mt-4 w-full">Submit vote</div>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-16 sm:grid-cols-3">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-soft text-brand"><Icon size={18} /></span>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-3xl px-5 py-20">
        <h2 className="text-2xl font-semibold tracking-tight">Your AI is the brain. PollBox does the work.</h2>
        <p className="mt-3 text-muted">PollBox exposes a remote MCP server built on the open Model Context Protocol, so it works with both Anthropic Claude and OpenAI GPT models. Connect it once, then create, publish, update, close and analyse polls just by asking. PollBox contains no AI of its own and needs no AI API keys. Your assistant calls the tools; PollBox stores the poll and serves the public link.</p>
        <blockquote className="mt-6 rounded-xl border-l-4 border-brand bg-brand-soft p-4 text-sm">“Create a poll asking my team which day works best for our weekly meeting. Options: Monday, Tuesday, Wednesday, Thursday.”</blockquote>

        <h3 className="mt-12 text-lg font-semibold tracking-tight">Connect your assistant</h3>
        <p className="mt-2 text-sm text-muted">Endpoint: <code className="rounded bg-surface px-1.5 py-0.5 text-xs">/api/mcp</code> (Streamable HTTP; OAuth 2.1 or your personal API key).</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="card p-5">
            <p className="font-semibold">Anthropic Claude</p>
            <p className="mt-1 text-sm text-muted">Claude Code or Claude Desktop</p>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-surface p-3 text-xs leading-relaxed">{`claude mcp add --transport http pollbox \\
  <your-url>/api/mcp \\
  --header "Authorization: Bearer <your key>"`}</pre>
          </div>
          <div className="card p-5">
            <p className="font-semibold">OpenAI GPT</p>
            <p className="mt-1 text-sm text-muted">Responses API remote MCP tool</p>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-surface p-3 text-xs leading-relaxed">{`tools: [{
  type: "mcp",
  server_label: "pollbox",
  server_url: "<your-url>/api/mcp",
  authorization: "<your key>"
}]`}</pre>
          </div>
        </div>
        <div className="card mt-4 p-5">
          <p className="font-semibold">claude.ai and ChatGPT connectors</p>
          <p className="mt-1 text-sm text-muted">Add a custom connector and paste the endpoint URL, <code className="rounded bg-surface px-1.5 py-0.5 text-xs">&lt;your-url&gt;/api/mcp</code>. No key needed: PollBox supports OAuth, so you’ll sign in to your PollBox account and choose which permissions to grant. Get your personal API key from Dashboard → Connect AI.</p>
        </div>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">© PollBox</footer>
    </div>
  );
}
