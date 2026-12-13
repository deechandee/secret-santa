"use client";

import { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import type { LocalizedContentBundle } from "@/lib/default-content";
import type { AdminContextProps } from "./AdminShell";

interface LangRow {
  code: string;
  name: string;
  nativeName: string;
  isDefault: boolean;
  isEnabled: boolean;
}

type ContentSubTab =
  | "hero"
  | "howItWorks"
  | "sections"
  | "announcement"
  | "footer"
  | "legal"
  | "seo";

export function ContentTab({ ctx }: { ctx: AdminContextProps }) {
  const [languages, setLanguages] = useState<LangRow[]>([]);
  const [selectedLang, setSelectedLang] = useState("en");
  const [subTab, setSubTab] = useState<ContentSubTab>("hero");
  const [translations, setTranslations] = useState<Record<string, Record<string, unknown>>>({});
  const [defaultEn, setDefaultEn] = useState<LocalizedContentBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ctx.adminFetch("/api/admin/content");
      const json = await res.json();
      setLanguages(json.languages || []);
      setTranslations(json.translationsByLang || {});
      setDefaultEn(json.defaultEn || null);
    } catch {
      ctx.notify("Failed to load content", "error");
    } finally {
      setLoading(false);
    }
  }, [ctx]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getSection = <K extends keyof LocalizedContentBundle>(
    key: K
  ): LocalizedContentBundle[K] => {
    const fallback = defaultEn?.[key];
    const enSaved = translations.en?.[key] as Partial<LocalizedContentBundle[K]> | undefined;
    const langSaved = translations[selectedLang]?.[key] as
      | Partial<LocalizedContentBundle[K]>
      | undefined;

    if (selectedLang === "en") {
      return { ...(fallback as object), ...(enSaved as object) } as LocalizedContentBundle[K];
    }
    return {
      ...(fallback as object),
      ...(enSaved as object),
      ...(langSaved as object),
    } as LocalizedContentBundle[K];
  };

  const updateLocalSection = <K extends keyof LocalizedContentBundle>(
    key: K,
    nextVal: LocalizedContentBundle[K]
  ) => {
    setTranslations((prev) => ({
      ...prev,
      [selectedLang]: {
        ...(prev[selectedLang] || {}),
        [key]: nextVal,
      },
    }));
  };

  const saveSection = async <K extends keyof LocalizedContentBundle>(
    key: K,
    data: LocalizedContentBundle[K]
  ) => {
    setSaving(true);
    try {
      const res = await ctx.adminFetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ langCode: selectedLang, sectionKey: key, data }),
      });
      if (!res.ok) {
        const d = await res.json();
        ctx.notify(d.error || "Save failed", "error");
      } else {
        ctx.notify(`Saved "${key}" (${selectedLang.toUpperCase()}) + backup created`);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading || !defaultEn) {
    return <p className="text-sm text-ink-muted">Loading content editor...</p>;
  }

  const hero = getSection("hero");
  const finalCta = getSection("finalCta");
  const howItWorks = getSection("howItWorks");
  const headings = getSection("sectionHeadings");
  const sample = getSection("sample");
  const countdown = getSection("countdown");
  const announcement = getSection("announcement");
  const footer = getSection("footer");
  const legalPrivacy = getSection("legal_privacy");
  const legalRefund = getSection("legal_refund");
  const legalTerms = getSection("legal_terms");
  const seo = getSection("seo");

  return (
    <div className="space-y-6">
      {/* Language Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Languages">
          {languages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              role="tab"
              aria-selected={selectedLang === lang.code}
              onClick={() => setSelectedLang(lang.code)}
              className={`rounded-control px-4 py-2 text-xs font-semibold transition-colors ${
                selectedLang === lang.code
                  ? "bg-accent text-accent-contrast"
                  : "border border-border bg-surface text-ink hover:bg-surface-alt"
              }`}
            >
              {lang.nativeName} ({lang.code.toUpperCase()})
            </button>
          ))}
        </div>
        {selectedLang !== "en" && (
          <p className="text-xs text-ink-muted">
            Any blank fields automatically fall back to English on the public site.
          </p>
        )}
      </div>

      {/* Section Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["hero", "Hero & Final CTA"],
            ["howItWorks", "How It Works"],
            ["sections", "Sample, Countdown & Headings"],
            ["announcement", "Announcement Bar"],
            ["footer", "Footer Text"],
            ["legal", "Legal Pages"],
            ["seo", "SEO Metadata"],
          ] as Array<[ContentSubTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              subTab === id
                ? "bg-ink text-white"
                : "border border-border bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* HERO & FINAL CTA */}
      {subTab === "hero" && (
        <div className="space-y-6">
          <section className="card-minimal space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Hero Section</h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveSection("hero", hero)}
                className="btn-primary px-4 py-2 text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Hero</span>
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink">Top Badge</label>
                <input
                  type="text"
                  value={hero.badge}
                  onChange={(e) =>
                    updateLocalSection("hero", { ...hero, badge: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">
                  Sample Card Label
                </label>
                <input
                  type="text"
                  value={hero.sampleLabel}
                  onChange={(e) =>
                    updateLocalSection("hero", { ...hero, sampleLabel: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Headline</label>
              <input
                type="text"
                value={hero.headline}
                onChange={(e) =>
                  updateLocalSection("hero", { ...hero, headline: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Subline</label>
              <textarea
                rows={2}
                value={hero.subline}
                onChange={(e) =>
                  updateLocalSection("hero", { ...hero, subline: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-ink">Primary CTA</label>
                <input
                  type="text"
                  value={hero.primaryCta}
                  onChange={(e) =>
                    updateLocalSection("hero", { ...hero, primaryCta: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">Secondary CTA</label>
                <input
                  type="text"
                  value={hero.secondaryCta}
                  onChange={(e) =>
                    updateLocalSection("hero", { ...hero, secondaryCta: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">Sample Caption</label>
                <input
                  type="text"
                  value={hero.sampleCaption}
                  onChange={(e) =>
                    updateLocalSection("hero", { ...hero, sampleCaption: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
            </div>
          </section>

          <section className="card-minimal space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Final CTA Banner</h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveSection("finalCta", finalCta)}
                className="btn-primary px-4 py-2 text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Final CTA</span>
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Title</label>
              <input
                type="text"
                value={finalCta.title}
                onChange={(e) =>
                  updateLocalSection("finalCta", { ...finalCta, title: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Subtitle</label>
              <textarea
                rows={2}
                value={finalCta.subtitle}
                onChange={(e) =>
                  updateLocalSection("finalCta", { ...finalCta, subtitle: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink">Button Text</label>
                <input
                  type="text"
                  value={finalCta.buttonText}
                  onChange={(e) =>
                    updateLocalSection("finalCta", {
                      ...finalCta,
                      buttonText: e.target.value,
                    })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">Secondary Link Text</label>
                <input
                  type="text"
                  value={finalCta.secondaryText}
                  onChange={(e) =>
                    updateLocalSection("finalCta", {
                      ...finalCta,
                      secondaryText: e.target.value,
                    })
                  }
                  className="input-field mt-1"
                />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* HOW IT WORKS */}
      {subTab === "howItWorks" && (
        <section className="card-minimal space-y-5 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">How It Works (3 Steps)</h2>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveSection("howItWorks", howItWorks)}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Steps</span>
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink">Eyebrow</label>
              <input
                type="text"
                value={howItWorks.eyebrow}
                onChange={(e) =>
                  updateLocalSection("howItWorks", { ...howItWorks, eyebrow: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Section Title</label>
              <input
                type="text"
                value={howItWorks.title}
                onChange={(e) =>
                  updateLocalSection("howItWorks", { ...howItWorks, title: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink">Subtitle</label>
            <input
              type="text"
              value={howItWorks.subtitle}
              onChange={(e) =>
                updateLocalSection("howItWorks", { ...howItWorks, subtitle: e.target.value })
              }
              className="input-field mt-1"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {howItWorks.steps.map((st, idx) => (
              <div key={idx} className="space-y-3 rounded-control border border-border bg-bg p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                  Step {idx + 1}
                </p>
                <input
                  type="text"
                  value={st.title}
                  onChange={(e) => {
                    const nextSteps = howItWorks.steps.map((item, i) =>
                      i === idx ? { ...item, title: e.target.value } : item
                    );
                    updateLocalSection("howItWorks", { ...howItWorks, steps: nextSteps });
                  }}
                  placeholder="Step title"
                  className="input-field"
                />
                <textarea
                  rows={3}
                  value={st.description}
                  onChange={(e) => {
                    const nextSteps = howItWorks.steps.map((item, i) =>
                      i === idx ? { ...item, description: e.target.value } : item
                    );
                    updateLocalSection("howItWorks", { ...howItWorks, steps: nextSteps });
                  }}
                  placeholder="Step description"
                  className="input-field"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SAMPLE, COUNTDOWN, HEADINGS */}
      {subTab === "sections" && (
        <div className="space-y-6">
          <section className="card-minimal space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Sample Video Copy</h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveSection("sample", sample)}
                className="btn-primary px-4 py-2 text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Sample Copy</span>
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Set the actual Sample Video URL (YouTube, Vimeo, or MP4) under Settings &amp; Languages.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink">Title</label>
                <input
                  type="text"
                  value={sample.title}
                  onChange={(e) =>
                    updateLocalSection("sample", { ...sample, title: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">Play Button Label</label>
                <input
                  type="text"
                  value={sample.watchLabel}
                  onChange={(e) =>
                    updateLocalSection("sample", { ...sample, watchLabel: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Subtitle</label>
              <textarea
                rows={2}
                value={sample.subtitle}
                onChange={(e) =>
                  updateLocalSection("sample", { ...sample, subtitle: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
          </section>

          <section className="card-minimal space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Countdown Copy</h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveSection("countdown", countdown)}
                className="btn-primary px-4 py-2 text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Countdown Copy</span>
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Set the order deadline date/time under Settings &amp; Languages.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink">Title</label>
                <input
                  type="text"
                  value={countdown.title}
                  onChange={(e) =>
                    updateLocalSection("countdown", { ...countdown, title: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">CTA Button Text</label>
                <input
                  type="text"
                  value={countdown.ctaText}
                  onChange={(e) =>
                    updateLocalSection("countdown", { ...countdown, ctaText: e.target.value })
                  }
                  className="input-field mt-1"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Subtitle</label>
              <input
                type="text"
                value={countdown.subtitle}
                onChange={(e) =>
                  updateLocalSection("countdown", { ...countdown, subtitle: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
          </section>

          <section className="card-minimal space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">
                Section Headings (Packages, Reviews, FAQ)
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveSection("sectionHeadings", headings)}
                className="btn-primary px-4 py-2 text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Headings</span>
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink">Packages Title</label>
                <input
                  type="text"
                  value={headings.productsTitle}
                  onChange={(e) =>
                    updateLocalSection("sectionHeadings", {
                      ...headings,
                      productsTitle: e.target.value,
                    })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">
                  Packages Pricing Footnote
                </label>
                <input
                  type="text"
                  value={headings.productsPlaceholderNote}
                  onChange={(e) =>
                    updateLocalSection("sectionHeadings", {
                      ...headings,
                      productsPlaceholderNote: e.target.value,
                    })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">FAQ Title</label>
                <input
                  type="text"
                  value={headings.faqTitle}
                  onChange={(e) =>
                    updateLocalSection("sectionHeadings", {
                      ...headings,
                      faqTitle: e.target.value,
                    })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">Testimonials Title</label>
                <input
                  type="text"
                  value={headings.testimonialsTitle}
                  onChange={(e) =>
                    updateLocalSection("sectionHeadings", {
                      ...headings,
                      testimonialsTitle: e.target.value,
                    })
                  }
                  className="input-field mt-1"
                />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ANNOUNCEMENT BAR */}
      {subTab === "announcement" && (
        <section className="card-minimal space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Announcement Bar</h2>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveSection("announcement", announcement)}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Announcement</span>
            </button>
          </div>
          <p className="text-xs text-ink-muted">
            Toggle the announcement bar visibility on or off under Settings &amp; Languages.
          </p>
          <div>
            <label className="block text-xs font-medium text-ink">Banner Text</label>
            <input
              type="text"
              value={announcement.text}
              onChange={(e) =>
                updateLocalSection("announcement", { ...announcement, text: e.target.value })
              }
              className="input-field mt-1"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink">Link Label</label>
              <input
                type="text"
                value={announcement.linkLabel}
                onChange={(e) =>
                  updateLocalSection("announcement", {
                    ...announcement,
                    linkLabel: e.target.value,
                  })
                }
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Link Path</label>
              <input
                type="text"
                value={announcement.linkHref}
                onChange={(e) =>
                  updateLocalSection("announcement", {
                    ...announcement,
                    linkHref: e.target.value,
                  })
                }
                placeholder="/order"
                className="input-field mt-1"
              />
            </div>
          </div>
        </section>
      )}

      {/* FOOTER */}
      {subTab === "footer" && (
        <section className="card-minimal space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Footer Copy</h2>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveSection("footer", footer)}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Footer</span>
            </button>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink">Tagline</label>
            <textarea
              rows={2}
              value={footer.tagline}
              onChange={(e) =>
                updateLocalSection("footer", { ...footer, tagline: e.target.value })
              }
              className="input-field mt-1"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink">Trust Note</label>
              <input
                type="text"
                value={footer.note}
                onChange={(e) =>
                  updateLocalSection("footer", { ...footer, note: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">
                Copyright (use {"{year}"} placeholder)
              </label>
              <input
                type="text"
                value={footer.copyright}
                onChange={(e) =>
                  updateLocalSection("footer", { ...footer, copyright: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
          </div>
        </section>
      )}

      {/* LEGAL PAGES */}
      {subTab === "legal" && (
        <div className="space-y-6">
          {(
            [
              ["legal_privacy", legalPrivacy, "Privacy Policy"],
              ["legal_refund", legalRefund, "Refund Policy"],
              ["legal_terms", legalTerms, "Terms of Service"],
            ] as const
          ).map(([key, doc, heading]) => (
            <section key={key} className="card-minimal space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-ink">{heading}</h2>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveSection(key, doc)}
                  className="btn-primary px-4 py-2 text-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save {heading}</span>
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-ink">Page Title</label>
                  <input
                    type="text"
                    value={doc.title}
                    onChange={(e) =>
                      updateLocalSection(key, { ...doc, title: e.target.value })
                    }
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">Last Updated</label>
                  <input
                    type="text"
                    value={doc.lastUpdated}
                    onChange={(e) =>
                      updateLocalSection(key, { ...doc, lastUpdated: e.target.value })
                    }
                    className="input-field mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">Document Text</label>
                <textarea
                  rows={8}
                  value={doc.body}
                  onChange={(e) =>
                    updateLocalSection(key, { ...doc, body: e.target.value })
                  }
                  className="input-field mt-1 font-mono text-xs"
                />
              </div>
            </section>
          ))}
        </div>
      )}

      {/* SEO METADATA */}
      {subTab === "seo" && (
        <section className="card-minimal space-y-5 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Per-Page SEO Title &amp; Description
              </h2>
              <p className="text-xs text-ink-muted">
                Populates page titles, meta descriptions, and Open Graph tags.
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveSection("seo", seo)}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save SEO</span>
            </button>
          </div>

          <div className="space-y-4">
            {(
              Object.keys(defaultEn.seo) as Array<keyof LocalizedContentBundle["seo"]>
            ).map((pageKey) => {
              const entry = seo[pageKey] || defaultEn.seo[pageKey];
              return (
                <div
                  key={pageKey}
                  className="grid gap-3 rounded-control border border-border bg-bg p-4 sm:grid-cols-2"
                >
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gold">
                      {pageKey} — Title
                    </label>
                    <input
                      type="text"
                      value={entry.title}
                      onChange={(e) =>
                        updateLocalSection("seo", {
                          ...seo,
                          [pageKey]: { ...entry, title: e.target.value },
                        })
                      }
                      className="input-field mt-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gold">
                      {pageKey} — Meta Description
                    </label>
                    <input
                      type="text"
                      value={entry.description}
                      onChange={(e) =>
                        updateLocalSection("seo", {
                          ...seo,
                          [pageKey]: { ...entry, description: e.target.value },
                        })
                      }
                      className="input-field mt-1"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
