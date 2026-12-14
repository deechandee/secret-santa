import type { Metadata } from "next";
import type { CSSProperties } from "react";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/inter";
import { buildAccentTokens } from "@/lib/color";
import { getSiteSettings } from "@/lib/content";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Santaroo — Personalized Video Messages from Santa",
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
