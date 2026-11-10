"use client";
import { useEffect, useState } from "react";

type Variant = "short" | "date" | "full" | "relative";

const FORMATS: Record<Exclude<Variant, "relative">, Intl.DateTimeFormatOptions> = {
  short: { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
  date: { day: "numeric", month: "short", year: "numeric" },
  full: { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" },
};

function ago(d: Date) {
  const s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

/**
 * Renders a timestamp in the viewer's own time zone. The server only knows UTC, so it renders UTC
 * (labelled where a time is shown) and the browser replaces it with local time right after load.
 * Every timestamp in the dashboard goes through this so none are left in UTC.
 */
export function LocalTime({ iso, variant = "short" }: { iso: string; variant?: Variant }) {
  const d = new Date(iso);
  const base = variant === "relative" ? "full" : variant;
  const [text, setText] = useState(() => `${d.toLocaleString("en-GB", { ...FORMATS[base], timeZone: "UTC" })}${base === "date" ? "" : " UTC"}`);
  const [title, setTitle] = useState("");
  useEffect(() => {
    const local = d.toLocaleString("en-GB", FORMATS[base]);
    setText(variant === "relative" ? `${ago(d)} · ${local}` : local);
    setTitle(d.toLocaleString("en-GB", { dateStyle: "full", timeStyle: "long" }));
  }, [iso, variant]); // eslint-disable-line react-hooks/exhaustive-deps
  return <time dateTime={iso} title={title} suppressHydrationWarning>{text}</time>;
}
