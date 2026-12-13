import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Play, Sparkles, Star } from "lucide-react";
import { CountdownTimer } from "@/components/CountdownTimer";
import { FaqAccordion } from "@/components/FaqAccordion";
import { Reveal } from "@/components/Reveal";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import {
  buildLocalePath,
  buildPageMetadata,
  formatCurrency,
  getLocalizedBundle,
  getPublicFaqs,
  getPublicProducts,
  getPublicStats,
  getPublicTestimonials,
  getSiteSettings,
} from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  return buildPageMetadata(lang, "home", "/");
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;

  const [settings, bundle, products, faqs, testimonials, stats] = await Promise.all([
    getSiteSettings(),
    getLocalizedBundle(lang),
    getPublicProducts(lang),
    getPublicFaqs(lang),
    getPublicTestimonials(lang),
    getPublicStats(lang),
  ]);

  const orderUrl = buildLocalePath(lang, "/order");
  const certUrl = buildLocalePath(lang, "/certificate");

  return (
    <>
      {/* 2. HERO */}
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-muted shadow-soft">
              <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              <span>{bundle.hero.badge}</span>
            </div>

            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]">
              {bundle.hero.headline}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
              {bundle.hero.subline}
            </p>

            <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row sm:items-center">
              <Link
                href={orderUrl}
                className="btn-primary whitespace-nowrap px-6 py-3.5 text-sm sm:text-[15px]"
              >
                <span>{bundle.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <a
                href="#sample"
                className="btn-secondary whitespace-nowrap px-6 py-3.5 text-sm sm:text-[15px]"
              >
                <Play className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>{bundle.hero.secondaryCta}</span>
              </a>
            </div>
          </div>

          {/* Hero Sample Preview Card */}
          <div className="lg:col-span-6">
            <a
              href="#sample"
              aria-label={bundle.hero.secondaryCta}
              className="group block overflow-hidden rounded-card border border-border bg-surface p-3 shadow-card transition-shadow hover:shadow-lifted"
            >
              <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] bg-[#241C19]">
                {/* Warm minimalist illustration built with pure CSS/SVG */}
                <div
                  className="absolute inset-0 opacity-45"
                  style={{
                    background:
                      "radial-gradient(circle at 28% 25%, var(--accent) 0%, transparent 58%), radial-gradient(circle at 80% 80%, #B89146 0%, transparent 50%)",
                  }}
                  aria-hidden="true"
                />

                {/* Minimal decorative stars */}
                <svg
                  viewBox="0 0 400 250"
                  className="absolute inset-0 h-full w-full opacity-25"
                  aria-hidden="true"
                >
                  <circle cx="52" cy="48" r="2" fill="#F5EEDB" />
                  <circle cx="340" cy="42" r="2.5" fill="#E2C27B" />
                  <circle cx="310" cy="195" r="1.8" fill="#F5EEDB" />
                  <circle cx="88" cy="198" r="2" fill="#E2C27B" />
                  <path
                    d="M320 70 L322 76 L328 78 L322 80 L320 86 L318 80 L312 78 L318 76 Z"
                    fill="#E2C27B"
                  />
                  <path
                    d="M78 96 L79.5 100.5 L84 102 L79.5 103.5 L78 108 L76.5 103.5 L72 102 L76.5 100.5 Z"
                    fill="#F5EEDB"
                  />
                </svg>

                <div className="relative z-10 flex h-full flex-col items-center justify-center p-6 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-lifted transition-transform duration-200 group-hover:scale-105">
                    <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
                  </span>
                  <span className="mt-4 font-display text-xl font-medium text-white">
                    {bundle.hero.sampleLabel}
                  </span>
                  <span className="mt-1 text-xs text-white/75">
                    {bundle.hero.sampleCaption}
                  </span>
                </div>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24"
      >
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">
              {bundle.howItWorks.eyebrow}
            </p>
            <h2
              id="how-heading"
              className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
            >
              {bundle.howItWorks.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
              {bundle.howItWorks.subtitle}
            </p>
          </div>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {bundle.howItWorks.steps.slice(0, 3).map((step, idx) => (
            <Reveal key={idx} delayMs={idx * 90}>
              <article className="card-minimal flex h-full flex-col p-8">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft font-display text-lg font-semibold text-accent">
                  {idx + 1}
                </span>
                <h3 className="mt-6 font-display text-xl font-semibold text-ink">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  {step.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 4. PRODUCTS / PRICING */}
      <section
        id="packages"
        aria-labelledby="packages-heading"
        className="border-y border-border/70 bg-surface-alt/45 py-20 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">
                {bundle.sectionHeadings.productsEyebrow}
              </p>
              <h2
                id="packages-heading"
                className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
              >
                {bundle.sectionHeadings.productsTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
                {bundle.sectionHeadings.productsSubtitle}
              </p>
            </div>
          </Reveal>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product, idx) => (
              <Reveal key={product.id} delayMs={idx * 70}>
                <article
                  className={`flex h-full flex-col rounded-card border bg-surface p-6 transition-shadow hover:shadow-card ${
                    product.featured
                      ? "border-accent ring-1 ring-accent/25 shadow-card"
                      : "border-border shadow-soft"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    {product.badge ? (
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          product.featured
                            ? "bg-accent text-accent-contrast"
                            : "bg-gold-soft text-gold"
                        }`}
                      >
                        {product.badge}
                      </span>
                    ) : (
                      <span />
                    )}
                  </div>

                  <h3 className="mt-4 font-display text-xl font-semibold text-ink">
                    {product.name}
                  </h3>

                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-semibold text-accent">
                      {formatCurrency(product.price, product.currency)}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {product.description}
                  </p>

                  {product.features.length > 0 && (
                    <ul className="mt-6 flex-1 space-y-2.5 border-t border-border pt-5 text-xs text-ink-muted sm:text-sm">
                      {product.features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <Link
                    href={`${orderUrl}?product=${encodeURIComponent(product.id)}`}
                    className={`mt-6 w-full ${
                      product.featured ? "btn-primary" : "btn-secondary"
                    }`}
                  >
                    {bundle.sectionHeadings.productsCta}
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>

          {bundle.sectionHeadings.productsPlaceholderNote && (
            <p className="mt-8 text-center text-xs text-ink-muted">
              {bundle.sectionHeadings.productsPlaceholderNote}
            </p>
          )}
        </div>
      </section>

      {/* 5. SAMPLE VIDEO SECTION */}
      <section
        id="sample"
        aria-labelledby="sample-heading"
        className="mx-auto max-w-4xl px-4 py-20 sm:px-6 sm:py-24"
      >
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">
              {bundle.sample.eyebrow}
            </p>
            <h2
              id="sample-heading"
              className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
            >
              {bundle.sample.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
              {bundle.sample.subtitle}
            </p>
          </div>
        </Reveal>

        <Reveal delayMs={100} className="mt-10">
          <SampleVideoPlayer
            videoUrl={settings.sampleVideoUrl}
            watchLabel={bundle.sample.watchLabel}
            placeholderTitle={bundle.sample.placeholderTitle}
            placeholderNote={bundle.sample.placeholderNote}
            caption={bundle.hero.sampleCaption}
          />
        </Reveal>
      </section>

      {/* 6. TESTIMONIALS — HIDDEN until admin adds real ones */}
      {testimonials.length > 0 && (
        <section
          id="testimonials"
          aria-labelledby="testimonials-heading"
          className="border-y border-border/70 bg-surface-alt/45 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal>
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-gold">
                  {bundle.sectionHeadings.testimonialsEyebrow}
                </p>
                <h2
                  id="testimonials-heading"
                  className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
                >
                  {bundle.sectionHeadings.testimonialsTitle}
                </h2>
              </div>
            </Reveal>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {testimonials.map((t, idx) => (
                <Reveal key={t.id} delayMs={idx * 80}>
                  <figure className="card-minimal flex h-full flex-col justify-between p-7">
                    <div>
                      <div
                        className="flex items-center gap-1 text-gold"
                        aria-label={`${t.rating} out of 5 stars`}
                      >
                        {Array.from({ length: t.rating }).map((_, sIdx) => (
                          <Star
                            key={sIdx}
                            className="h-4 w-4 fill-current"
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <blockquote className="mt-4 text-sm leading-relaxed text-ink">
                        “{t.quote}”
                      </blockquote>
                    </div>
                    <figcaption className="mt-6 border-t border-border pt-4 text-xs">
                      <span className="font-semibold text-ink">{t.authorName}</span>
                      {t.authorLocation && (
                        <span className="text-ink-muted"> · {t.authorLocation}</span>
                      )}
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. STATISTICS BAR — HIDDEN until admin adds real numbers */}
      {stats.length > 0 && (
        <section aria-label="Key figures" className="bg-accent text-accent-contrast">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-center sm:grid-cols-2 sm:px-6 md:grid-cols-4">
            {stats.map((st) => (
              <div key={st.id}>
                <p className="font-display text-3xl font-semibold sm:text-4xl">
                  {st.value}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wider opacity-85 sm:text-sm">
                  {st.label}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8. COUNTDOWN */}
      <CountdownTimer
        deadlineIso={settings.countdownDeadline}
        langCode={lang}
        eyebrow={bundle.countdown.eyebrow}
        title={bundle.countdown.title}
        subtitle={bundle.countdown.subtitle}
        ctaText={bundle.countdown.ctaText}
        expiredText={bundle.countdown.expiredText}
        labels={{
          days: bundle.ui.days,
          hours: bundle.ui.hours,
          minutes: bundle.ui.minutes,
          seconds: bundle.ui.seconds,
        }}
      />

      {/* 9. FAQ ACCORDION */}
      {faqs.length > 0 && (
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24"
        >
          <Reveal>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">
                {bundle.sectionHeadings.faqEyebrow}
              </p>
              <h2
                id="faq-heading"
                className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
              >
                {bundle.sectionHeadings.faqTitle}
              </h2>
              <p className="mt-3 text-sm text-ink-muted sm:text-base">
                {bundle.sectionHeadings.faqSubtitle}
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80} className="mt-10">
            <FaqAccordion items={faqs} />
          </Reveal>
        </section>
      )}

      {/* 10. FINAL CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-card bg-accent px-6 py-14 text-center text-accent-contrast shadow-card sm:px-12 sm:py-16">
            <div
              className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl"
              aria-hidden="true"
            />
            <h2 className="relative font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {bundle.finalCta.title}
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-sm opacity-90 sm:text-base">
              {bundle.finalCta.subtitle}
            </p>
            <div className="relative mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href={orderUrl}
                className="inline-flex items-center gap-2 rounded-control bg-surface px-7 py-3.5 text-sm font-semibold text-ink shadow-soft transition-transform hover:scale-[1.01]"
              >
                <span>{bundle.finalCta.buttonText}</span>
                <ArrowRight className="h-4 w-4 text-accent" aria-hidden="true" />
              </Link>
              <Link
                href={certUrl}
                className="text-sm font-medium underline decoration-current/60 underline-offset-4 hover:decoration-current"
              >
                {bundle.finalCta.secondaryText}
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
