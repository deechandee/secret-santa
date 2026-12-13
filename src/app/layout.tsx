import type { Metadata } from "next";
import type { CSSProperties } from "react";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/noto-sans-sinhala/400.css";
import "@fontsource/noto-sans-sinhala/600.css";
import "@fontsource/noto-sans-sinhala/700.css";
import { buildAccentTokens } from "@/lib/color";
import { getSiteSettings } from "@/lib/content";
import "./globals.css";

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
    <html lang="en" style={accentVars}>
      <body className="min-h-screen bg-bg text-ink antialiased">{children}</body>
    </html>
  );
}
