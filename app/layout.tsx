import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { PORTFOLIO_URL } from "@/components/Credit";
import { appUrl } from "@/lib/polls";
import "./globals.css";

const font = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight" });
const title = "PollBox: ask in chat, decide together";
const description = "Tell Claude or ChatGPT what you want to ask. PollBox turns it into a link anyone can vote on.";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title,
  description,
  applicationName: "PollBox",
  authors: [{ name: "Archit Gulati", url: PORTFOLIO_URL }],
  creator: "Archit Gulati",
  openGraph: { title, description, siteName: "PollBox", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};
export const viewport: Viewport = { themeColor: "#121316" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
