import { notFound } from "next/navigation";
import { CookieConsentAndAnalytics } from "@/components/CookieConsent";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { StickyMobileCta } from "@/components/StickyMobileCta";
import {
  getLocalizedBundle,
  getSiteSettings,
  resolveValidLanguage,
} from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function LocalizedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const { match, enabled } = await resolveValidLanguage(lang);

  if (!match) {
    notFound();
  }

  const [settings, bundle] = await Promise.all([
    getSiteSettings(),
    getLocalizedBundle(lang),
  ]);

  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      <SiteHeader
        siteName={settings.siteName}
        logoUrl={settings.logoUrl}
        langCode={lang}
        languages={enabled.map((l) => ({
          code: l.code,
          name: l.name,
          nativeName: l.nativeName,
        }))}
        ui={bundle.ui}
        announcementEnabled={settings.announcementEnabled}
        announcement={bundle.announcement}
      />

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <SiteFooter
        siteName={settings.siteName}
        logoUrl={settings.logoUrl}
        langCode={lang}
        footer={bundle.footer}
        ui={bundle.ui}
        contactEmail={settings.contactEmail}
        contactPhone={settings.contactPhone}
        contactAddress={settings.contactAddress}
        socialInstagram={settings.socialInstagram}
        socialFacebook={settings.socialFacebook}
        socialYoutube={settings.socialYoutube}
        socialTiktok={settings.socialTiktok}
      />

      <StickyMobileCta langCode={lang} label={bundle.ui.stickyOrderCta} />
      <CookieConsentAndAnalytics ui={bundle.ui} analyticsId={settings.analyticsId} />
    </div>
  );
}
