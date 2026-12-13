"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { AdminContextProps } from "./AdminShell";

interface TestimonialRow {
  id: string;
  authorName: string;
  authorLocation: string;
  rating: number;
  visible: boolean;
  sortOrder: number;
  translations: Record<string, { quote: string }>;
}

interface StatRow {
  id: string;
  value: string;
  visible: boolean;
  sortOrder: number;
  translations: Record<string, { label: string }>;
}

interface LangRow {
  code: string;
  nativeName: string;
}

export function SocialProofTab({ ctx }: { ctx: AdminContextProps }) {
  const [languages, setLanguages] = useState<LangRow[]>([]);
  const [selectedLang, setSelectedLang] = useState("en");
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([]);
  const [stats, setStats] = useState<StatRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ctx.adminFetch("/api/admin/content");
      const json = await res.json();
      setLanguages(json.languages || []);
      setTestimonials(
        (json.testimonials || []).map(
          (t: {
            id: string;
            authorName: string;
            authorLocation: string;
            rating: number;
            visible: boolean;
            sortOrder: number;
            translationsJson: string;
          }) => ({
            ...t,
            translations: (() => {
              try {
                return JSON.parse(t.translationsJson);
              } catch {
                return {};
              }
            })(),
          })
        )
      );
      setStats(
        (json.stats || []).map(
          (s: {
            id: string;
            value: string;
            visible: boolean;
            sortOrder: number;
            translationsJson: string;
          }) => ({
            ...s,
            translations: (() => {
              try {
                return JSON.parse(s.translationsJson);
              } catch {
                return {};
              }
            })(),
          })
        )
      );
    } finally {
      setLoading(false);
    }
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  const addTestimonial = async () => {
    const res = await ctx.adminFetch("/api/admin/testimonials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authorName: "Parent Name",
        authorLocation: "",
        rating: 5,
        visible: true,
        translations: { en: { quote: "Real customer feedback goes here." } },
      }),
    });
    if (res.ok) {
      ctx.notify("Testimonial added");
      load();
    }
  };

  const saveTestimonial = async (t: TestimonialRow) => {
    const res = await ctx.adminFetch("/api/admin/testimonials", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(t),
    });
    if (res.ok) ctx.notify("Testimonial saved");
    else ctx.notify("Could not save testimonial", "error");
  };

  const deleteTestimonial = async (id: string) => {
    const res = await ctx.adminFetch(`/api/admin/testimonials?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      ctx.notify("Testimonial deleted");
    }
  };

  const addStat = async () => {
    const res = await ctx.adminFetch("/api/admin/stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        value: "100%",
        visible: true,
        translations: { en: { label: "Personalized Greetings" } },
      }),
    });
    if (res.ok) {
      ctx.notify("Statistic added");
      load();
    }
  };

  const saveStat = async (s: StatRow) => {
    const res = await ctx.adminFetch("/api/admin/stats", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(s),
    });
    if (res.ok) ctx.notify("Statistic saved");
    else ctx.notify("Could not save statistic", "error");
  };

  const deleteStat = async (id: string) => {
    const res = await ctx.adminFetch(`/api/admin/stats?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setStats((prev) => prev.filter((s) => s.id !== id));
      ctx.notify("Statistic deleted");
    }
  };

  if (loading) return <p className="text-sm text-ink-muted">Loading...</p>;

  return (
    <div className="space-y-8">
      {/* Language selector */}
      <div className="flex flex-wrap gap-2">
        {languages.map((lang) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => setSelectedLang(lang.code)}
            className={`rounded-control px-4 py-2 text-xs font-semibold ${
              selectedLang === lang.code
                ? "bg-accent text-accent-contrast"
                : "border border-border bg-surface text-ink hover:bg-surface-alt"
            }`}
          >
            {lang.nativeName} ({lang.code.toUpperCase()})
          </button>
        ))}
      </div>

      {/* Testimonials */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Testimonials</h2>
            <p className="text-xs text-ink-muted">
              Hidden on the public homepage until you add real parent reviews here.
            </p>
          </div>
          <button type="button" onClick={addTestimonial} className="btn-primary px-4 py-2 text-xs">
            <Plus className="h-4 w-4" />
            <span>Add review</span>
          </button>
        </div>

        {testimonials.length === 0 ? (
          <div className="card-minimal p-6 text-center text-sm text-ink-muted">
            No testimonials yet — section is currently hidden on the public site.
          </div>
        ) : (
          <div className="space-y-4">
            {testimonials.map((t) => (
              <div key={t.id} className="card-minimal space-y-3 p-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={t.authorName}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) =>
                          x.id === t.id ? { ...x, authorName: e.target.value } : x
                        )
                      )
                    }
                    placeholder="Author name"
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={t.authorLocation}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) =>
                          x.id === t.id ? { ...x, authorLocation: e.target.value } : x
                        )
                      )
                    }
                    placeholder="City / Country (optional)"
                    className="input-field"
                  />
                  <select
                    value={t.rating}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) =>
                          x.id === t.id ? { ...x, rating: Number(e.target.value) } : x
                        )
                      )
                    }
                    className="input-field"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={t.translations[selectedLang]?.quote || ""}
                  placeholder={t.translations.en?.quote || "Review quote"}
                  onChange={(e) =>
                    setTestimonials((prev) =>
                      prev.map((x) =>
                        x.id === t.id
                          ? {
                              ...x,
                              translations: {
                                ...x.translations,
                                [selectedLang]: { quote: e.target.value },
                              },
                            }
                          : x
                      )
                    )
                  }
                  className="input-field"
                />
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={t.visible}
                      onChange={(e) =>
                        setTestimonials((prev) =>
                          prev.map((x) =>
                            x.id === t.id ? { ...x, visible: e.target.checked } : x
                          )
                        )
                      }
                      className="h-4 w-4 accent-accent"
                    />
                    Visible
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => deleteTestimonial(t.id)}
                      className="rounded p-1.5 text-ink-muted hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => saveTestimonial(t)}
                      className="btn-primary px-4 py-1.5 text-xs"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Statistics */}
      <section className="space-y-4 border-t border-border pt-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Statistics Bar</h2>
            <p className="text-xs text-ink-muted">
              Hidden on the public homepage until you enter real verified figures.
            </p>
          </div>
          <button type="button" onClick={addStat} className="btn-primary px-4 py-2 text-xs">
            <Plus className="h-4 w-4" />
            <span>Add statistic</span>
          </button>
        </div>

        {stats.length === 0 ? (
          <div className="card-minimal p-6 text-center text-sm text-ink-muted">
            No statistics yet — bar is currently hidden on the public site.
          </div>
        ) : (
          <div className="space-y-3">
            {stats.map((s) => (
              <div
                key={s.id}
                className="card-minimal flex flex-wrap items-center gap-3 p-4"
              >
                <input
                  type="text"
                  value={s.value}
                  onChange={(e) =>
                    setStats((prev) =>
                      prev.map((x) => (x.id === s.id ? { ...x, value: e.target.value } : x))
                    )
                  }
                  placeholder="e.g. 500+"
                  className="input-field w-36"
                />
                <input
                  type="text"
                  value={s.translations[selectedLang]?.label || ""}
                  placeholder={s.translations.en?.label || "Label"}
                  onChange={(e) =>
                    setStats((prev) =>
                      prev.map((x) =>
                        x.id === s.id
                          ? {
                              ...x,
                              translations: {
                                ...x.translations,
                                [selectedLang]: { label: e.target.value },
                              },
                            }
                          : x
                      )
                    )
                  }
                  className="input-field flex-1 min-w-[200px]"
                />
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={s.visible}
                    onChange={(e) =>
                      setStats((prev) =>
                        prev.map((x) =>
                          x.id === s.id ? { ...x, visible: e.target.checked } : x
                        )
                      )
                    }
                    className="h-4 w-4 accent-accent"
                  />
                  Visible
                </label>
                <button
                  type="button"
                  onClick={() => deleteStat(s.id)}
                  className="rounded p-1.5 text-ink-muted hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => saveStat(s)}
                  className="btn-primary px-4 py-2 text-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
