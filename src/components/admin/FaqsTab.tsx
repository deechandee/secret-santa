"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, Save, Trash2 } from "lucide-react";
import type { FaqTranslation } from "@/lib/default-content";
import type { AdminContextProps } from "./AdminShell";

interface FaqRow {
  id: string;
  sortOrder: number;
  visible: boolean;
  translations: Record<string, FaqTranslation>;
}

interface LangRow {
  code: string;
  nativeName: string;
}

export function FaqsTab({ ctx }: { ctx: AdminContextProps }) {
  const [languages, setLanguages] = useState<LangRow[]>([]);
  const [selectedLang, setSelectedLang] = useState("en");
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ctx.adminFetch("/api/admin/content");
      const json = await res.json();
      setLanguages(json.languages || []);
      const parsed: FaqRow[] = (json.faqs || []).map(
        (f: { id: string; sortOrder: number; visible: boolean; translationsJson: string }) => ({
          id: f.id,
          sortOrder: f.sortOrder,
          visible: f.visible,
          translations: (() => {
            try {
              return JSON.parse(f.translationsJson);
            } catch {
              return {};
            }
          })(),
        })
      );
      setFaqs(parsed);
    } finally {
      setLoading(false);
    }
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  const updateFaqTranslation = (id: string, patch: Partial<FaqTranslation>) => {
    setFaqs((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const curr = f.translations[selectedLang] || { question: "", answer: "" };
        return {
          ...f,
          translations: {
            ...f.translations,
            [selectedLang]: { ...curr, ...patch },
          },
        };
      })
    );
  };

  const persistOrder = async (ordered: FaqRow[]) => {
    const withOrder = ordered.map((f, idx) => ({ ...f, sortOrder: idx }));
    setFaqs(withOrder);
    const res = await ctx.adminFetch("/api/admin/faqs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: withOrder.map((f) => f.id) }),
    });
    if (res.ok) ctx.notify("FAQ order saved");
  };

  const handleDrop = async (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx) {
      setDragIndex(null);
      return;
    }
    const next = [...faqs];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIdx, 0, moved);
    setDragIndex(null);
    await persistOrder(next);
  };

  const handleMove = async (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= faqs.length) return;
    const next = [...faqs];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    await persistOrder(next);
  };

  const handleSave = async (faq: FaqRow) => {
    setSavingId(faq.id);
    try {
      const res = await ctx.adminFetch("/api/admin/faqs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(faq),
      });
      if (res.ok) ctx.notify("FAQ saved + backup created");
      else ctx.notify("Failed to save FAQ", "error");
    } finally {
      setSavingId(null);
    }
  };

  const handleAdd = async () => {
    const res = await ctx.adminFetch("/api/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visible: true,
        sortOrder: faqs.length,
        translations: {
          en: {
            question: "New frequently asked question?",
            answer: "Write a clear, helpful answer here.",
          },
        },
      }),
    });
    if (res.ok) {
      ctx.notify("FAQ added");
      load();
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this FAQ item?")) return;
    const res = await ctx.adminFetch(`/api/admin/faqs?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFaqs((prev) => prev.filter((f) => f.id !== id));
      ctx.notify("FAQ deleted");
    }
  };

  if (loading) return <p className="text-sm text-ink-muted">Loading FAQs...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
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

        <button type="button" onClick={handleAdd} className="btn-primary px-4 py-2 text-xs">
          <Plus className="h-4 w-4" />
          <span>Add FAQ</span>
        </button>
      </div>

      <p className="text-xs text-ink-muted">
        Drag cards by the handle (or use the up/down arrows) to reorder FAQ items on the public
        site.
      </p>

      <div className="space-y-4">
        {faqs.map((faq, idx) => {
          const tr = faq.translations[selectedLang] || { question: "", answer: "" };
          const enRef = faq.translations.en;

          return (
            <div
              key={faq.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className={`card-minimal space-y-4 p-5 transition-opacity ${
                dragIndex === idx ? "opacity-50" : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-ink-muted">
                  <span
                    className="cursor-grab p-1 hover:text-ink"
                    title="Drag to reorder"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label="Move FAQ up"
                    className="rounded border border-border p-1 hover:text-ink disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === faqs.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label="Move FAQ down"
                    className="rounded border border-border p-1 hover:text-ink disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-xs font-semibold uppercase tracking-wider text-gold">
                    FAQ #{idx + 1}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={faq.visible}
                      onChange={(e) =>
                        setFaqs((prev) =>
                          prev.map((item) =>
                            item.id === faq.id ? { ...item, visible: e.target.checked } : item
                          )
                        )
                      }
                      className="h-4 w-4 accent-accent"
                    />
                    Visible
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDelete(faq.id)}
                    aria-label="Delete FAQ"
                    className="rounded p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={savingId === faq.id}
                    onClick={() => handleSave(faq)}
                    className="btn-primary px-4 py-2 text-xs"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingId === faq.id ? "Saving..." : "Save"}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  Question ({selectedLang.toUpperCase()})
                </label>
                <input
                  type="text"
                  value={tr.question}
                  placeholder={enRef?.question}
                  onChange={(e) => updateFaqTranslation(faq.id, { question: e.target.value })}
                  className="input-field mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  Answer ({selectedLang.toUpperCase()})
                </label>
                <textarea
                  rows={3}
                  value={tr.answer}
                  placeholder={enRef?.answer}
                  onChange={(e) => updateFaqTranslation(faq.id, { answer: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
