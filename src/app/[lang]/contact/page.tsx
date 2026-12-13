import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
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
  return buildPageMetadata(lang, "contact", "/contact");
}

export default async function ContactPage({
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
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {bundle.ui.contactTitle}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
          {bundle.ui.contactSubtitle}
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-12">
        <div className="space-y-4 md:col-span-4">
          <div className="card-minimal p-6">
            <h2 className="font-display text-lg font-semibold text-ink">
              {settings.siteName}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-ink-muted">
              {settings.contactEmail && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="break-all hover:text-accent"
                  >
                    {settings.contactEmail}
                  </a>
                </li>
              )}
              {settings.contactPhone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <span>{settings.contactPhone}</span>
                </li>
              )}
              {settings.contactAddress && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <span>{settings.contactAddress}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="md:col-span-8">
          <ContactForm ui={bundle.ui} />
        </div>
      </div>
    </div>
  );
}
