export const PORTFOLIO_URL = "https://www.thearchitgulati.com";

/** Copyright line with the maker's portfolio link, shown on every page. */
export function Credit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs text-muted ${className}`}>
      © 2026{" "}
      <a href={PORTFOLIO_URL} target="_blank" rel="noopener" className="font-semibold text-ink underline decoration-lime decoration-2 underline-offset-4 hover:decoration-ink">
        Archit Gulati
      </a>
    </p>
  );
}
