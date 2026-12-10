import type { Metadata, Viewport } from "next";
import { Anton, Hanken_Grotesk, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import type { CSSProperties } from "react";
import { A } from "@/data/content";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--f-display" });
const barlow = Barlow_Condensed({ weight: ["500", "600", "700"], subsets: ["latin"], variable: "--f-cond" });
const inter = Hanken_Grotesk({ subsets: ["latin"], variable: "--f-ui" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_ORIGIN || "https://rtem-united-experience.rtem-design.chatgpt.site"),
  openGraph: { title: "UNITED · The Red Devil Experience", description: "Walk into Old Trafford, choose your stand and explore the shirts and stories of United.", images: [{ url: A + "/stadium/seat-section.webp", width: 1280, height: 720 }] },
  twitter: { card: "summary_large_image" },
  title: "UNITED — The Red Devil Experience",
  description: "One Club. One Heart. One United. An independent fan experience by RTEM Design. Unofficial, not affiliated with Manchester United Football Club.",
};

export const viewport: Viewport = { themeColor: "#080808" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${barlow.variable} ${inter.variable}`} style={{
        "--passage-fog": `url("${A}/stadium/passage-mist.webp")`,
        "--devil-key": `url("${A}/devil/devil-key.webp")`,
        "--devil-mask": `url("${A}/brand/red-devil.webp")`,
        "--aerial-cover": `url("${A}/stadium/flight-start.webp")`,
      } as CSSProperties}>
      <body>{children}</body>
    </html>
  );
}
