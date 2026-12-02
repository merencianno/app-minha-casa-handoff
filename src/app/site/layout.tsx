import type { Viewport } from "next";
import { newsreader } from "@/styles/fontes";
import "./_ui/site.css";

export const viewport: Viewport = { themeColor: "#0d0d10" };

/* Newsreader do mesmo arquivo do app; Sentient e Instrument Sans entram por @font-face no site.css (public/fontes). */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={newsreader.variable}>{children}</div>;
}
