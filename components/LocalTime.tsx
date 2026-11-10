"use client";
import { useEffect, useState } from "react";

const SHORT: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };

/** Renders a timestamp in the viewer's own time zone. The server can only know UTC, so it shows UTC until the browser takes over. */
export function LocalTime({ iso }: { iso: string }) {
  const d = new Date(iso);
  const [text, setText] = useState(() => `${d.toLocaleString("en-GB", { ...SHORT, timeZone: "UTC" })} UTC`);
  const [title, setTitle] = useState("");
  useEffect(() => {
    setText(d.toLocaleString("en-GB", SHORT));
    setTitle(d.toLocaleString("en-GB", { dateStyle: "full", timeStyle: "long" }));
  }, [iso]); // eslint-disable-line react-hooks/exhaustive-deps
  return <time dateTime={iso} title={title}>{text}</time>;
}
