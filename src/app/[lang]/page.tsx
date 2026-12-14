import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, EyeOff, Play, ServerOff, ShieldCheck, Star } from "lucide-react";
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

const STEP_VISUALS = [
  {
    src: "/images/step-1-details.svg",
    alt: "Santaroo North Pole wish envelope with polaroid photos and holly sprigs",
    badgeClass: "bg-[#DD070F] text-white",
    borderClass: "border-[#FCA100]/40",
  },
  {
    src: "/images/step-2-studio.svg",
    alt: "Santaroo North Pole video workshop with Santa on the studio monitor",
    badgeClass: "bg-[#102C19] text-white",
    borderClass: "border-[#257A05]/30",
  },
  {
    src: "/images/step-3-delivery.svg",
    alt: "Santaroo personalized Santa video ready to watch by the Christmas tree",
    badgeClass: "bg-[#1485B4] text-white",
    borderClass: "border-[#1485B4]/30",
  },
];

const PACKAGE_ACCENTS = [
  {
    topBar: "from-[#DD070F] via-[#EE1C25] to-[#FCA100]",
    badge: "bg-[#DD070F] text-white",
    check: "text-[#DD070F]",
  },
  {
    topBar: "from-[#FCA100] to-[#F5C000]",
    badge: "bg-[#FFF3D6] text-[#9A5B00]",
    check: "text-[#C67B00]",
  },
  {
    topBar: "from-[#102C19] to-[#257A05]",
    badge: "bg-[#E6F4EA] text-[#102C19]",
    check: "text-[#257A05]",
  },
  {
    topBar: "from-[#1485B4] to-[#5955A5]",
    badge: "bg-[#E8F4FB] text-[#0E5E80]",
    check: "text-[#1485B4]",
  },
];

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
      {/* 2. HERO — Colorful Festive Santaroo Showcase */}
      <section className="relative overflow-hidden border-b border-border/70">
        {/* Soft joyful Santaroo palette background washes */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 12% 18%, rgba(252, 161, 0, 0.14) 0%, transparent 42%), radial-gradient(circle at 88% 22%, rgba(221, 7, 15, 0.11) 0%, transparent 46%), radial-gradient(circle at 75% 88%, rgba(37, 122, 5, 0.09) 0%, transparent 44%)",
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FCA100]/45 bg-[#FFF9EB] px-3.5 py-1.5 text-xs font-semibold text-ink shadow-soft">
              <img
                src="/brand/santaroo-icon.svg"
                alt=""
                aria-hidden="true"
                className="h-5 w-auto"
              />
              <span>{bundle.hero.badge}</span>
            </div>

            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[3.2rem]">
              {bundle.hero.headline}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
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

            {/* Colorful trust chips referencing brand palette */}
            <div className="mt-7 flex flex-wrap items-center gap-2.5 text-xs font-medium text-ink">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3 py-1 text-[#8A5200]">
                <span className="h-2 w-2 rounded-full bg-[#FCA100]" aria-hidden="true" />
                Up to 5 children
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3 py-1 text-[#102C19]">
                <span className="h-2 w-2 rounded-full bg-[#257A05]" aria-hidden="true" />
                Photos never saved on servers
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4FB] px-3 py-1 text-[#0E5E80]">
                <span className="h-2 w-2 rounded-full bg-[#1485B4]" aria-hidden="true" />
                HD email delivery
              </span>
            </div>
          </div>

          {/* Hero Santaroo Illustrated Preview Card */}
          <div className="lg:col-span-6">
            <a
              href="#sample"
              className="group relative block overflow-hidden rounded-card border-2 border-[#FCA100]/45 bg-surface p-2.5 shadow-lifted transition-transform duration-300 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] bg-[#9E0B14]">
                <img
                  src="/images/hero-santaroo-stage.svg"
                  alt="Santaroo personalized Santa video greeting preview with festive trees, fairy lights, and gifts"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />

                {/* Top-left official Santaroo logo badge */}
                <div className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 shadow-soft backdrop-blur-sm">
                  <img
                    src={settings.logoUrl || "/brand/santaroo-logo.svg"}
                    alt=""
                    aria-hidden="true"
                    className="h-5 w-auto object-contain"
                  />
                </div>

                {/* Top-right HD badge */}
                <div className="absolute right-3 top-3 rounded-full bg-[#102C19]/85 px-3 py-1 text-[11px] font-semibold text-[#FDDC5C] backdrop-blur-sm">
                  HD 1080p
                </div>

                {/* Bottom play overlay bar */}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/75 via-black/45 to-transparent px-4 pb-3.5 pt-10 text-white">
                  <div>
                    <p className="font-display text-base font-bold leading-tight sm:text-lg">
                      {bundle.hero.sampleLabel}
                    </p>
                    <p className="mt-0.5 text-xs text-white/85">
                      {bundle.hero.sampleCaption}
                    </p>
                  </div>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-lifted ring-4 ring-white/30 transition-transform duration-200 group-hover:scale-110">
                    <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS — 3 Colorful Illustrated Step Cards */}
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="scroll-mt-20 mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24"
      >
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#9A5B00]">
              {bundle.howItWorks.eyebrow}
            </p>
            <h2
              id="how-heading"
              className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
            >
              {bundle.howItWorks.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
              {bundle.howItWorks.subtitle}
            </p>
          </div>
        </Reveal>

        <div className="mt-14 grid gap-7 md:grid-cols-3">
          {bundle.howItWorks.steps.slice(0, 3).map((step, idx) => {
            const visual = STEP_VISUALS[idx] || STEP_VISUALS[0];
            return (
              <Reveal key={idx} delayMs={idx * 90}>
                <article
                  className={`flex h-full flex-col overflow-hidden rounded-card border bg-surface shadow-soft transition-shadow hover:shadow-card ${visual.borderClass}`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-alt">
                    <img
                      src={visual.src}
                      alt={visual.alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-bold shadow-card ring-2 ring-white ${visual.badgeClass}`}
                    >
                      {idx + 1}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="font-display text-lg font-bold text-ink sm:text-xl">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                      {step.description}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 4. PRODUCTS / PRICING — Colorful Festive Package Cards */}
      <section
        id="packages"
        aria-labelledby="packages-heading"
        className="scroll-mt-20 relative border-y border-border/70 py-20 sm:py-24"
        style={{
          background:
            "linear-gradient(180deg, #FFF9F0 0%, #FAF3E8 50%, #FAF7F2 100%)",
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-accent">
                {bundle.sectionHeadings.productsEyebrow}
              </p>
              <h2
                id="packages-heading"
                className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
              >
                {bundle.sectionHeadings.productsTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
                {bundle.sectionHeadings.productsSubtitle}
              </p>
            </div>
          </Reveal>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product, idx) => {
              const palette = PACKAGE_ACCENTS[idx % PACKAGE_ACCENTS.length];
              return (
                <Reveal key={product.id} delayMs={idx * 70}>
                  <article
                    className={`flex h-full flex-col overflow-hidden rounded-card border bg-surface transition-all hover:-translate-y-0.5 hover:shadow-card ${
                      product.featured
                        ? "border-accent ring-2 ring-accent/20 shadow-card"
                        : "border-border shadow-soft"
                    }`}
                  >
                    {/* Colorful Santaroo brand top ribbon */}
                    <div
                      className={`h-2 w-full bg-gradient-to-r ${palette.topBar}`}
                      aria-hidden="true"
                    />

                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-start justify-between gap-2">
                        {product.badge ? (
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-[11px] font-bold ${
                              product.featured
                                ? "bg-accent text-accent-contrast"
                                : palette.badge
                            }`}
                          >
                            {product.badge}
                          </span>
                        ) : (
                          <span />
                        )}
                      </div>

                      <h3 className="mt-4 font-display text-xl font-bold text-ink">
                        {product.name}
                      </h3>

                      <div className="mt-3 flex items-baseline gap-1.5">
                        <span className="font-display text-3xl font-bold text-accent">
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
                                className={`mt-0.5 h-4 w-4 shrink-0 ${palette.check}`}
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
                    </div>
                  </article>
                </Reveal>
              );
            })}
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
        className="scroll-mt-20 mx-auto max-w-4xl px-4 py-20 sm:px-6 sm:py-24"
      >
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#102C19]">
              {bundle.sample.eyebrow}
            </p>
            <h2
              id="sample-heading"
              className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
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

      {/* 5B. FAMILY PRIVACY GUARANTEE — Zero Public Disclosure & Zero Server Storage */}
      <section
        id="privacy-guarantee"
        aria-labelledby="privacy-guarantee-heading"
        className="mx-auto max-w-6xl px-4 pb-8 pt-2 sm:px-6"
      >
        <Reveal>
          <div className="overflow-hidden rounded-card border-2 border-[#257A05]/25 bg-gradient-to-br from-[#F1FAF4] via-[#FFFFFF] to-[#FFF9EB] shadow-card">
            <div
              className="h-1.5 w-full bg-gradient-to-r from-[#102C19] via-[#257A05] to-[#FCA100]"
              aria-hidden="true"
            />
            <div className="p-7 sm:p-10">
              <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#102C19]">
                    <ShieldCheck className="h-4 w-4 text-[#257A05]" aria-hidden="true" />
                    <span>100% Family Privacy Guarantee</span>
                  </span>
                  <h2
                    id="privacy-guarantee-heading"
                    className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
                  >
                    Your child&apos;s photos and videos stay strictly private — always.
                  </h2>
                </div>
                <img
                  src="/brand/santaroo-icon.svg"
                  alt=""
                  aria-hidden="true"
                  className="hidden h-14 w-auto shrink-0 md:block"
                />
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="flex items-start gap-3.5 rounded-control border border-[#257A05]/20 bg-white/90 p-5 shadow-soft">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <EyeOff className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-ink">
                      Never Publicly Disclosed — Not Even as Testimonials
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      We never publish, showcase, or disclose anyone&apos;s real photos or
                      videos anywhere — not on our website, not on social media, and never even
                      as customer testimonials.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-control border border-[#257A05]/20 bg-white/90 p-5 shadow-soft">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F4EA] text-[#102C19]">
                    <ServerOff className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-ink">
                      Never Saved on Our Servers
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      Any photos or videos you send us are never saved or stored on our servers.
                      They are forwarded privately only to craft your family&apos;s personal
                      greeting and are never kept on our web servers.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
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
                <p className="text-xs font-bold uppercase tracking-widest text-gold">
                  {bundle.sectionHeadings.testimonialsEyebrow}
                </p>
                <h2
                  id="testimonials-heading"
                  className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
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
                        className="flex items-center gap-1 text-[#FCA100]"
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
                <p className="font-display text-3xl font-bold sm:text-4xl">
                  {st.value}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wider opacity-90 sm:text-sm">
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
          className="scroll-mt-20 mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24"
        >
          <Reveal>
            <div className="text-center">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4FB] px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#0E5E80]">
                {bundle.sectionHeadings.faqEyebrow}
              </p>
              <h2
                id="faq-heading"
                className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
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

      {/* 10. FINAL CTA — Vibrant Santaroo Brand Pattern Banner + Colorful Gift Illustration */}
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-card bg-accent text-accent-contrast shadow-lifted">
            {/* Santaroo Brand Guideline repeating Santa pattern watermark */}
            <div
              className="pointer-events-none absolute inset-0 bg-repeat opacity-90"
              style={{
                backgroundImage: "url('/brand/santaroo-pattern.svg')",
                backgroundSize: "150px 180px",
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(125deg, rgba(0,0,0,0.08) 0%, rgba(252,161,0,0.12) 100%)",
              }}
              aria-hidden="true"
            />

            <div className="relative grid items-center gap-8 px-6 py-12 sm:px-12 sm:py-14 lg:grid-cols-12">
              <div className="text-center lg:col-span-7 lg:text-left">
                <img
                  src="/brand/santaroo-logo-white.svg"
                  alt=""
                  aria-hidden="true"
                  className="mx-auto h-9 w-auto object-contain lg:mx-0"
                />
                <h2 className="mt-5 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                  {bundle.finalCta.title}
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-sm opacity-95 sm:text-base lg:mx-0">
                  {bundle.finalCta.subtitle}
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
                  <Link
                    href={orderUrl}
                    className="inline-flex items-center gap-2 rounded-control bg-surface px-7 py-3.5 text-sm font-bold text-ink shadow-card transition-transform hover:scale-[1.02]"
                  >
                    <span>{bundle.finalCta.buttonText}</span>
                    <ArrowRight className="h-4 w-4 text-accent" aria-hidden="true" />
                  </Link>
                  <Link
                    href={certUrl}
                    className="text-sm font-semibold underline decoration-current/70 underline-offset-4 hover:decoration-current"
                  >
                    {bundle.finalCta.secondaryText}
                  </Link>
                </div>
              </div>

              <div className="mx-auto max-w-[320px] lg:col-span-5 lg:max-w-none">
                <img
                  src="/images/cta-santaroo-gifts.svg"
                  alt="Santaroo Santa icon surrounded by colorful Christmas gifts and golden stars"
                  loading="lazy"
                  className="h-auto w-full object-contain"
                />
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
