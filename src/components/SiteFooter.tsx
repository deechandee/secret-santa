import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { FooterContent, UiStrings } from "@/lib/default-content";
import { buildLocalePath } from "@/lib/locale-path";

interface SiteFooterProps {
  siteName: string;
  logoUrl: string;
  langCode: string;
  footer: FooterContent;
  ui: UiStrings;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  socialInstagram: string;
  socialFacebook: string;
  socialYoutube: string;
  socialTiktok: string;
}

export function SiteFooter({
  siteName,
  logoUrl,
  langCode,
  footer,
  ui,
  contactEmail,
  contactPhone,
  contactAddress,
  socialInstagram,
  socialFacebook,
  socialYoutube,
  socialTiktok,
}: SiteFooterProps) {
  const year = new Date().getFullYear();
  const copyrightText = (footer.copyright || "© {year} Santaroo.").replace(
    "{year}",
    String(year)
  );

  const socials = [
    { label: "Instagram", href: socialInstagram },
    { label: "Facebook", href: socialFacebook },
    { label: "YouTube", href: socialYoutube },
    { label: "TikTok", href: socialTiktok },
  ].filter((s) => s.href && s.href.trim().length > 0);

  return (
    <footer className="border-t border-border bg-surface pb-24 pt-16 md:pb-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand column */}
          <div className="md:col-span-1">
            <Link href={buildLocalePath(langCode, "/")} className="inline-flex items-center py-1">
              <img
                src={logoUrl || "/brand/santaroo-logo.svg"}
                alt={siteName}
                className="h-9 w-auto max-w-[170px] object-contain"
              />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">{footer.tagline}</p>
            {footer.note && (
              <p className="mt-3 text-xs text-ink-muted/90">{footer.note}</p>
            )}
          </div>

          {/* Explore column */}
          <div>
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-ink">
              {ui.footerExplore}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link
                  href={buildLocalePath(langCode, "/order")}
                  className="transition-colors hover:text-accent"
                >
                  {ui.navOrderNow}
                </Link>
              </li>
              <li>
                <Link
                  href={buildLocalePath(langCode, "/letter")}
                  className="transition-colors hover:text-accent"
                >
                  {ui.navLetter}
                </Link>
              </li>
              <li>
                <Link
                  href={buildLocalePath(langCode, "/certificate")}
                  className="transition-colors hover:text-accent"
                >
                  {ui.navCertificate}
                </Link>
              </li>
              <li>
                <Link
                  href={buildLocalePath(langCode, "/contact")}
                  className="transition-colors hover:text-accent"
                >
                  {ui.navContact}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal column */}
          <div>
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-ink">
              {ui.footerLegal}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link
                  href={buildLocalePath(langCode, "/privacy")}
                  className="transition-colors hover:text-accent"
                >
                  {ui.privacyPolicy}
                </Link>
              </li>
              <li>
                <Link
                  href={buildLocalePath(langCode, "/refund")}
                  className="transition-colors hover:text-accent"
                >
                  {ui.refundPolicy}
                </Link>
              </li>
              <li>
                <Link
                  href={buildLocalePath(langCode, "/terms")}
                  className="transition-colors hover:text-accent"
                >
                  {ui.termsOfService}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social column */}
          <div>
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-ink">
              {ui.footerContact}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-ink-muted">
              {contactEmail && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <a
                    href={`mailto:${contactEmail}`}
                    className="break-all transition-colors hover:text-accent"
                  >
                    {contactEmail}
                  </a>
                </li>
              )}
              {contactPhone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <span>{contactPhone}</span>
                </li>
              )}
              {contactAddress && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <span>{contactAddress}</span>
                </li>
              )}
            </ul>
            {socials.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-ink-muted sm:flex-row">
          <p>{copyrightText}</p>
          <p>{siteName}</p>
        </div>
      </div>
    </footer>
  );
}
