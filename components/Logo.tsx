import Link from "next/link";

/** The PollBox mark: a chat bubble holding a poll. Same geometry as public/brand/mark.svg. */
export function Mark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={className}>
      <rect width="64" height="64" rx="17" className="fill-night" />
      <path d="M22 12h20a9 9 0 0 1 9 9v15a9 9 0 0 1-9 9H29L18 54v-10.4A9 9 0 0 1 13 36V21a9 9 0 0 1 9-9Z" className="fill-lime" />
      <g className="fill-on-lime">
        <rect x="21" y="27" width="5.5" height="10" rx="2.75" />
        <rect x="29.25" y="19" width="5.5" height="18" rx="2.75" />
        <rect x="37.5" y="23" width="5.5" height="14" rx="2.75" />
      </g>
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex min-h-10 items-center gap-2 text-[17px] font-bold tracking-tight text-ink">
      <Mark />
      PollBox
    </Link>
  );
}
