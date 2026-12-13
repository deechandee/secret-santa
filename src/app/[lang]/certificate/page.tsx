import type { Metadata } from "next";
import { CertificateGenerator } from "@/components/CertificateGenerator";
import {
  buildPageMetadata,
  getLocalizedBundle,
  getSiteSettings,
} from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  return buildPageMetadata(lang, "certificate", "/certificate");
}

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const [bundle, settings] = await Promise.all([
    getLocalizedBundle(lang),
    getSiteSettings(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {bundle.ui.certTitle}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
          {bundle.ui.certSubtitle}
        </p>
      </div>

      <CertificateGenerator
        siteName={settings.siteName}
        accentColor={settings.accentColor}
        ui={bundle.ui}
      />
    </div>
  );
}
