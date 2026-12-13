import type { Metadata } from "next";
import { Noto_Sans_Sinhala, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import type { CSSProperties } from "react";
import { buildAccentTokens } from "@/lib/color";
import { getSiteSettings } from "@/lib/content";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const notoSinhala = Noto_Sans_Sinhala({
  subsets: ["sinhala"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sinhala",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Secret Santa — Personalized Video Messages from Santa",
  description: "Personalized video messages from Santa for joyful family celebrations.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const accentVars = buildAccentTokens(settings.accentColor) as CSSProperties;

  return (
    <html
      lang="en"
      className={`${playfair.variable} ${jakarta.variable} ${notoSinhala.variable}`}
      style={accentVars}
    >
      <body className="min-h-screen bg-bg text-ink antialiased">{children}</body>
    </html>
  );
}
