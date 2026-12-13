import type { Metadata } from "next";
import { LegalDocument } from "@/components/LegalDocument";
import { buildPageMetadata, getLocalizedBundle } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  return buildPageMetadata(lang, "privacy", "/privacy");
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const bundle = await getLocalizedBundle(lang);
  return <LegalDocument doc={bundle.legal_privacy} />;
}
