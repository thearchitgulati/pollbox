import { ImageResponse } from "next/og";
import { getPublicPollBySlug } from "@/lib/polls";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A poll on PollBox";

/** The card shown when a poll link is shared: the question and its options. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const poll = await getPublicPollBySlug((await params).slug).catch(() => null);
  const title = poll?.title ?? "PollBox";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#121316", color: "#ffffff" }}>
        <div style={{ display: "flex", fontSize: 34, color: "#a6ee4f" }}>PollBox</div>
        <div style={{ display: "flex", fontSize: title.length > 80 ? 52 : 70, lineHeight: 1.15, wordBreak: "break-word" }}>{title.length > 140 ? `${title.slice(0, 139)}…` : title}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          {(poll?.options ?? []).map((o) => (
            <div key={o.id} style={{ display: "flex", padding: "12px 26px", borderRadius: 999, background: "#24272f", fontSize: 30 }}>
              {o.option_text.length > 36 ? `${o.option_text.slice(0, 35)}…` : o.option_text}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
