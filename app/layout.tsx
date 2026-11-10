import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PollBox — Create. Share. Decide.",
  description: "Create polls with Claude or GPT through MCP. Share with anyone. See what people think.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
