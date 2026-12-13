"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import type { ProductTranslation } from "@/lib/default-content";
import type { AdminContextProps } from "./AdminShell";

interface ProductRow {
  id: string;
  slug: string;
  price: number;
  currency: string;
  visible: boolean;
  featured: boolean;
  sortOrder: number;
  translations: Record<string, ProductTranslation>;
}

interface LangRow {
  code: string;
  nativeName: string;
}

export function ProductsTab({ ctx }: { ctx: AdminContextProps }) {
  const [languages, setLanguages] = useState<LangRow[]>([]);
  const [selectedLang, setSelectedLang] = useState("en");
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ctx.adminFetch("/api/admin/content");
      const json = await res.json();
      setLanguages(json.languages || []);
      const parsed: ProductRow[] = (json.products || []).map(
        (p: {
          id: string;
          slug: string;
          price: number;
          currency: string;
          visible: boolean;
          featured: boolean;
          sortOrder: number;
          translationsJson: string;
        }) => ({
          id: p.id,
          slug: p.slug,
          price: p.price,
          currency: p.currency,
          visible: p.visible,
          featured: p.featured,
          sortOrder: p.sortOrder,
          translations: (() => {
            try {
              return JSON.parse(p.translationsJson);
            } catch {
              return {};
            }
          })(),
        })
      );
      setProducts(parsed);
    } finally {
      setLoading(false);
    }
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  const updateProduct = (id: string, patch: Partial<ProductRow>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const updateTranslation = (
    id: string,
    patch: Partial<ProductTranslation>
  ) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const curr = p.translations[selectedLang] || {
          name: "",
          description: "",
          badge: "",
          features: [],
        };
        return {
          ...p,
          translations: {
            ...p.translations,
            [selectedLang]: { ...curr, ...patch },
          },
        };
      })
    );
  };

  const handleSave = async (prod: ProductRow) => {
    setSavingId(prod.id);
    try {
      const res = await ctx.adminFetch("/api/admin/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prod),
      });
      if (!res.ok) {
        const d = await res.json();
        ctx.notify(d.error || "Could not save product", "error");
      } else {
        ctx.notify(`Saved "${prod.translations.en?.name || prod.slug}" + backup created`);
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleAdd = async () => {
    const slug = `package-${Date.now().toString().slice(-4)}`;
    const res = await ctx.adminFetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        price: 19,
        currency: "USD",
        visible: true,
        featured: false,
        sortOrder: products.length,
        translations: {
          en: {
            name: "New Holiday Package",
            description: "Describe this personalized package.",
            badge: "",
            features: ["Digital delivery by email"],
          },
        },
      }),
    });
    if (res.ok) {
      ctx.notify("Product added");
      load();
    } else {
      const d = await res.json();
      ctx.notify(d.error || "Could not add product", "error");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this product?")) return;
    const res = await ctx.adminFetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      ctx.notify("Product deleted");
    }
  };

  const handleMove = async (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= products.length) return;
    const reordered = [...products];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    const updated = reordered.map((p, idx) => ({ ...p, sortOrder: idx }));
    setProducts(updated);

    const res = await ctx.adminFetch("/api/admin/products", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: updated.map((p) => p.id) }),
    });
    if (res.ok) ctx.notify("Product order updated");
  };

  if (loading) return <p className="text-sm text-ink-muted">Loading products...</p>;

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
          <span>Add product</span>
        </button>
      </div>

      <div className="space-y-5">
        {products.map((prod, idx) => {
          const tr = prod.translations[selectedLang] || {
            name: "",
            description: "",
            badge: "",
            features: [],
          };
          const enRef = prod.translations.en;

          return (
            <div key={prod.id} className="card-minimal space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label="Move product up"
                    className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-ink disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === products.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label="Move product down"
                    className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-ink disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <h2 className="font-display text-lg font-semibold text-ink">
                    {enRef?.name || prod.slug}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={prod.visible}
                      onChange={(e) => updateProduct(prod.id, { visible: e.target.checked })}
                      className="h-4 w-4 accent-accent"
                    />
                    Visible
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={prod.featured}
                      onChange={(e) => updateProduct(prod.id, { featured: e.target.checked })}
                      className="h-4 w-4 accent-accent"
                    />
                    Highlighted
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDelete(prod.id)}
                    aria-label="Delete product"
                    className="rounded-lg p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={savingId === prod.id}
                    onClick={() => handleSave(prod)}
                    className="btn-primary px-4 py-2 text-xs"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingId === prod.id ? "Saving..." : "Save"}</span>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-ink">Slug</label>
                  <input
                    type="text"
                    value={prod.slug}
                    onChange={(e) => updateProduct(prod.id, { slug: e.target.value })}
                    className="input-field mt-1 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">Price</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={prod.price}
                    onChange={(e) =>
                      updateProduct(prod.id, { price: parseFloat(e.target.value) || 0 })
                    }
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">Currency</label>
                  <input
                    type="text"
                    maxLength={5}
                    value={prod.currency}
                    onChange={(e) =>
                      updateProduct(prod.id, { currency: e.target.value.toUpperCase() })
                    }
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">
                    Badge ({selectedLang.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={tr.badge || ""}
                    placeholder={enRef?.badge || "Optional"}
                    onChange={(e) => updateTranslation(prod.id, { badge: e.target.value })}
                    className="input-field mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-ink">
                    Product Name ({selectedLang.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={tr.name}
                    placeholder={enRef?.name}
                    onChange={(e) => updateTranslation(prod.id, { name: e.target.value })}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">
                    Description ({selectedLang.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={tr.description}
                    placeholder={enRef?.description}
                    onChange={(e) =>
                      updateTranslation(prod.id, { description: e.target.value })
                    }
                    className="input-field mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  Bullet Features — one per line ({selectedLang.toUpperCase()})
                </label>
                <textarea
                  rows={3}
                  value={(tr.features || []).join("\n")}
                  placeholder={(enRef?.features || []).join("\n")}
                  onChange={(e) =>
                    updateTranslation(prod.id, {
                      features: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="input-field mt-1 text-xs"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
