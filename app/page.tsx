import Link from "next/link";
import { ArrowRight, Check, Download, Eye, Lock, MessageSquare, Plus, ShieldCheck } from "lucide-react";
import { Logo, Mark } from "@/components/Logo";
import { Credit, PORTFOLIO_URL } from "@/components/Credit";
import { GitHubIcon } from "@/components/GitHubIcon";
import { CopyButton } from "@/components/CopyButton";
import { appUrl } from "@/lib/polls";

const REPO_URL = "https://github.com/thearchitgulati/pollbox";

const questions = ["Team lunch", "Offsite venue", "Sprint retro", "Book club pick", "Meeting day", "Next feature", "Game night", "Mentor topic"];
const answers = ["Tacos · 42%", "Goa · 9 votes", "Tuesdays · 11", "Dune · 6 votes", "Thursday · 38%", "Dark mode · 17", "Friday · 8 votes", "Career · 54%"];

const chips = ["Team lunch", "Offsite dates", "Sprint retro format", "Roadmap priorities", "Book club pick", "Meeting time", "Event venue", "Workshop topic", "Swag colour", "Movie night", "Release name", "Study group slot"];

const faqs = [
  { q: "Do people need an account to vote?", a: "No. They open the link, pick, type their name and submit. Only the person creating polls signs in." },
  { q: "Does PollBox use its own AI?", a: "No. Your assistant writes the poll and reads the results. PollBox stores it, serves the link and counts. It needs no AI API keys." },
  { q: "Which assistants work?", a: "Any app that can add a remote MCP server. Claude and ChatGPT are tested, and the connect guide covers others." },
  { q: "What is recorded when someone votes?", a: "Their name, browser, operating system and device type, not their IP address. The poll owner can see and export these. The voting form says so, and you can remove your response from the same page." },
  { q: "Can someone vote twice?", a: "One vote per browser. Clearing cookies or switching browser allows another, so don't use PollBox for elections." },
];

function SideList({ items, active, side }: { items: string[]; active: number; side: "left" | "right" }) {
  return (
    <ul aria-hidden className={`pointer-events-none absolute top-24 hidden space-y-3 text-sm font-medium xl:block ${side === "left" ? "left-8 text-left" : "right-8 text-right"}`}>
      {items.map((item, i) => (
        <li key={item} style={{ opacity: i === active ? 1 : Math.max(0.08, 0.45 - Math.abs(i - active) * 0.1) }} className={i === active ? "font-bold text-ink" : "text-ink"}>
          {i === active && side === "left" && <span className="mr-2 text-[10px]">▶</span>}
          {item}
          {i === active && side === "right" && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-lime" />}
        </li>
      ))}
    </ul>
  );
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mx-auto mb-10 max-w-xl text-center">
      <h2 className="text-3xl font-bold tracking-[-0.03em] sm:text-4xl">{title}</h2>
      <p className="mt-3 text-muted">{sub}</p>
    </div>
  );
}

const feature = "card flex flex-col overflow-hidden p-6";
const stage = "mb-5 flex min-h-44 flex-1 flex-col justify-center rounded-xl bg-surface p-4";

export default function Landing() {
  const mcp = `${appUrl()}/api/mcp`;
  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 rounded-2xl bg-panel p-1.5 text-sm font-medium shadow-soft md:flex">
          <a href="#features" className="rounded-lg px-3 py-1.5 text-muted hover:text-ink">Features</a>
          <a href="#faq" className="rounded-lg px-3 py-1.5 text-muted hover:text-ink">FAQ</a>
          <a href={REPO_URL} aria-label="PollBox on GitHub" title="PollBox on GitHub" className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:text-ink"><GitHubIcon /></a>
          <Link href="/connect" className="inline-flex items-center gap-1.5 rounded-lg bg-night px-3 py-1.5 text-lime">Connect your AI<ArrowRight size={14} /></Link>
        </nav>
        <div className="flex gap-2">
          <Link href="/login" className="btn-primary !py-2 min-h-10">Log in</Link>
          <Link href="/signup" className="btn-ghost !py-2 min-h-10 max-[380px]:hidden">Sign up</Link>
        </div>
      </header>

      <main>
        <section className="relative mx-auto max-w-7xl px-5 pb-24 pt-16 text-center sm:pt-24">
          <SideList items={questions} active={4} side="left" />
          <SideList items={answers} active={4} side="right" />
          <div className="mx-auto mb-6 w-fit animate-float"><Mark size={72} className="drop-shadow-xl" /></div>
          <h1 className="mx-auto max-w-3xl text-[2.6rem] font-bold leading-[0.98] tracking-[-0.04em] [word-spacing:0.08em] sm:text-7xl">Ask in chat.<br />Decide together.</h1>
          <p className="mx-auto mt-6 max-w-md text-lg text-muted">Tell your AI assistant what you want to ask. PollBox turns it into a link anyone can vote on.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="btn-lime">Create a free poll</Link>
            <a href="#connect" className="btn-ghost !py-3">Connect your AI</a>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 pb-24 text-center">
          <p className="text-2xl font-semibold leading-snug tracking-[-0.02em] sm:text-3xl">
            An assistant can write a poll in seconds. It can't host a link, limit each browser to one vote or remember the answers.{" "}
            <span className="text-muted">PollBox does that part, so your group decides instead of scrolling past.</span>
          </p>
          <a href={PORTFOLIO_URL} target="_blank" rel="noopener" className="mt-8 inline-flex items-center gap-3 rounded-2xl bg-panel px-4 py-3 text-left shadow-soft">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-night text-sm font-bold text-lime">AG</span>
            <span className="text-sm"><b className="block">Archit Gulati</b><span className="text-muted">Built PollBox · see my portfolio</span></span>
          </a>
        </section>

        <section id="features" className="scroll-mt-8 bg-[radial-gradient(60%_60%_at_10%_40%,var(--color-glow),transparent),radial-gradient(50%_50%_at_95%_55%,var(--color-glow),transparent)] px-5 py-20">
          <Heading title="Everything after “write me a poll”" sub="The parts a chat window can't do on its own." />
          <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-6">
            <article className={`${feature} md:col-span-3`}>
              <div className={`${stage} gap-3`}>
                <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-night px-4 py-2.5 text-sm text-white">Poll the team on lunch: pizza, sushi or tacos.</p>
                <p className="w-fit rounded-2xl rounded-bl-sm bg-panel px-4 py-2.5 text-sm shadow-soft">Published. Here's your link <span className="font-semibold text-brand">/p/team-lunch</span></p>
              </div>
              <h3 className="flex items-center gap-2 font-bold"><MessageSquare size={17} />Create by asking</h3>
              <p className="mt-1 text-sm text-muted">Draft, edit, publish and close without leaving the conversation.</p>
            </article>
            <article className={`${feature} md:col-span-3`}>
              <div className={`${stage} gap-3`}>
                {[["Tacos", 58], ["Sushi", 27], ["Pizza", 15]].map(([label, pct]) => (
                  <div key={label} className="text-xs font-semibold">
                    <div className="mb-1 flex justify-between"><span>{label}</span><span className="text-muted">{pct}%</span></div>
                    <div className="h-3 rounded-full bg-panel"><div className="h-full rounded-full bg-lime" style={{ width: `${pct}%` }} /></div>
                  </div>
                ))}
              </div>
              <h3 className="font-bold">Real counts, not guesses</h3>
              <p className="mt-1 text-sm text-muted">Results come from stored ballots. Zero-vote options are listed too.</p>
            </article>
            <article className={`${feature} md:col-span-2`}>
              <div className={`${stage} items-center gap-2 text-sm font-medium`}>
                <p className="flex w-full items-center gap-2 rounded-xl bg-panel p-3 shadow-soft"><Eye size={15} />Read results<Check size={15} className="ml-auto text-brand" /></p>
                <p className="flex w-full items-center gap-2 rounded-xl bg-panel p-3 text-muted"><Lock size={15} />Publish<span className="ml-auto text-xs">off</span></p>
              </div>
              <h3 className="flex items-center gap-2 font-bold"><ShieldCheck size={17} />You set the limits</h3>
              <p className="mt-1 text-sm text-muted">Choose what each assistant or key may do.</p>
            </article>
            <article className={`${feature} md:col-span-2`}>
              <div className={`${stage} items-center`}>
                <div className="w-full space-y-2 text-sm font-medium">
                  {["Monday", "Tuesday", "Friday"].map((day, i) => (
                    <p key={day} className={`flex items-center gap-2.5 rounded-xl border bg-panel p-2.5 ${i < 2 ? "border-ink" : "border-line text-muted"}`}>
                      <span className={`grid h-4 w-4 place-items-center rounded ${i < 2 ? "bg-lime text-on-lime" : "border border-line"}`}>{i < 2 && <Check size={11} />}</span>{day}
                    </p>
                  ))}
                </div>
              </div>
              <h3 className="font-bold">One or several choices</h3>
              <p className="mt-1 text-sm text-muted">2 to 6 options, one ballot per browser.</p>
            </article>
            <article className={`${feature} md:col-span-2`}>
              <div className={`${stage} items-center gap-3`}>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-panel shadow-soft"><Download size={22} /></span>
                <code className="rounded-lg bg-panel px-3 py-1 text-xs">respondents.csv</code>
              </div>
              <h3 className="font-bold">See who said what</h3>
              <p className="mt-1 text-sm text-muted">Filter by name, option or date, then export.</p>
            </article>
          </div>
        </section>

        <section id="connect" className="scroll-mt-8 px-5 py-20">
          <Heading title="Connect your assistant" sub="One address. Sign in once and choose the permissions." />
          <p className="-mt-6 mb-8 text-center text-sm"><Link href="/connect" className="font-semibold text-brand underline underline-offset-4">See the step-by-step guide with pictures</Link></p>
          <div className="mx-auto max-w-4xl">
            <div className="card flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
              <code className="min-w-0 flex-1 basis-full break-all rounded-xl bg-surface px-4 py-3 text-sm sm:basis-0">{mcp}</code>
              <CopyButton text={mcp} label="Copy address" />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="card p-7">
                <p className="text-sm font-semibold text-muted">Any MCP app, such as Claude or ChatGPT</p>
                <h3 className="mt-1 text-xl font-bold tracking-tight">Add a custom connector</h3>
                <ol className="mt-5 space-y-3 text-sm">
                  {["Paste the address above", "Sign in to PollBox", "Pick permissions and approve"].map((step, i) => (
                    <li key={step} className="flex items-center gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lime text-xs font-bold text-on-lime">{i + 1}</span>{step}</li>
                  ))}
                </ol>
              </div>
              <div className="rounded-2xl bg-night p-7 text-white">
                <p className="text-sm font-semibold text-white/60">Claude Code and API clients</p>
                <h3 className="mt-1 text-xl font-bold tracking-tight">Use your personal key</h3>
                <pre className="mt-5 overflow-x-auto rounded-xl bg-white/10 p-4 text-xs leading-relaxed">{`claude mcp add --transport http pollbox \\
  ${mcp} \\
  --header "Authorization: Bearer <key>"`}</pre>
                <p className="mt-4 text-sm text-white/60">Generate it in Dashboard → Connect AI.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-8 px-5 py-20">
          <Heading title="Got questions?" sub="The short answers, including the parts to know before you share a link." />
          <div className="mx-auto grid max-w-4xl items-start gap-4 md:grid-cols-[1.6fr_1fr]">
            <div className="space-y-2">
              {faqs.map((f, i) => (
                <details key={f.q} name="faq" open={i === 0} className="group rounded-xl bg-panel shadow-soft">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}<Plus size={16} className="shrink-0 transition group-open:rotate-45" />
                  </summary>
                  <p className="px-4 pb-4 text-sm text-muted">{f.a}</p>
                </details>
              ))}
            </div>
            <div className="card p-6 text-center">
              <Mark size={44} className="mx-auto" />
              <h3 className="mt-4 font-bold">Rather run your own?</h3>
              <p className="mt-1 text-sm text-muted">PollBox is open under the MIT license. Host it on your own Supabase and Vercel.</p>
              <a href={REPO_URL} className="btn-primary mt-4"><GitHubIcon size={16} />View on GitHub</a>
            </div>
          </div>
        </section>

        <section className="px-3 sm:px-6">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-panel py-14 text-center shadow-soft">
            <h2 className="px-5 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">What will you ask first?</h2>
            <p className="mt-3 px-5 text-muted">Free to use today. Your first link takes about a minute.</p>
            <Link href="/signup" className="btn-primary mt-6">Get started</Link>
            <div aria-hidden className="mt-10 space-y-3 [mask-image:linear-gradient(90deg,transparent,#000_20%,#000_80%,transparent)]">
              {[chips.slice(0, 6), chips.slice(6)].map((row, r) => (
                <div key={r} className="flex w-max animate-marquee" style={r ? { animationDirection: "reverse" } : undefined}>
                  {[...row, ...row, ...row, ...row].map((chip, i) => (
                    <span key={i} className="mr-3 inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line px-4 py-2 text-sm font-medium"><span className="h-2 w-2 rounded-full bg-lime" />{chip}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 pb-8 pt-20">
        <p className="text-4xl font-bold leading-none tracking-[-0.04em] sm:text-6xl">Stop guessing<br /><span className="text-muted">what your group wants.</span></p>
        <div className="mt-14 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 text-xs font-medium text-muted [&>a]:py-3">
            <a href={REPO_URL} aria-label="PollBox on GitHub" title="PollBox on GitHub" className="hover:text-ink"><GitHubIcon size={18} /></a>
            <Link href="/connect" className="hover:text-ink">Connect guide</Link>
            <a href={`${REPO_URL}/tree/main/docs`} className="hover:text-ink">Docs</a>
            <a href={`${REPO_URL}/blob/main/docs/security.md`} className="hover:text-ink">Privacy and security</a>
            <a href={PORTFOLIO_URL} target="_blank" rel="noopener" className="hover:text-ink">Portfolio</a>
          </nav>
          <Credit />
        </div>
      </footer>
    </div>
  );
}
