"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2, Upload } from "lucide-react";
import { buildAccentTokens } from "@/lib/color";
import type { AdminContextProps } from "./AdminShell";

interface SiteSettingsData {
  siteName: string;
  logoUrl: string;
  accentColor: string;
  checkoutUrl: string;
  analyticsId: string;
  countdownDeadline: string;
  announcementEnabled: boolean;
  sampleVideoUrl: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  socialInstagram: string;
  socialFacebook: string;
  socialYoutube: string;
  socialTiktok: string;
}

interface LangRow {
  code: string;
  name: string;
  nativeName: string;
  isDefault: boolean;
  isEnabled: boolean;
}

const ACCENT_PRESETS = [
  { label: "Deep Festive Red", hex: "#8B1E2D" },
  { label: "Forest Pine Green", hex: "#1B4332" },
  { label: "Cranberry Velvet", hex: "#7A1C32" },
  { label: "Evergreen Spruce", hex: "#1F4E46" },
  { label: "Winter Midnight", hex: "#1E3A5F" },
];

export function SettingsTab({ ctx }: { ctx: AdminContextProps }) {
  const router = useRouter();
  const [settings, setSettings] = useState<SiteSettingsData | null>(null);
  const [languages, setLanguages] = useState<LangRow[]>([]);
  const [newLangCode, setNewLangCode] = useState("");
  const [newLangName, setNewLangName] = useState("");
  const [newLangNative, setNewLangNative] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const load = useCallback(async () => {
    const [setRes, langRes] = await Promise.all([
      ctx.adminFetch("/api/admin/settings"),
      ctx.adminFetch("/api/admin/languages"),
    ]);
    const setJson = await setRes.json();
    const langJson = await langRes.json();
    setSettings(setJson.settings || null);
    setLanguages(langJson.languages || []);
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  const applyThemeTokensLive = (hex: string) => {
    const tokens = buildAccentTokens(hex);
    const root = document.documentElement;
    for (const [k, v] of Object.entries(tokens)) {
      root.style.setProperty(k, v);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await ctx.adminFetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        ctx.notify(data.error || "Could not save settings", "error");
      } else {
        setSettings(data.settings);
        applyThemeTokensLive(data.settings.accentColor);
        ctx.notify("Settings saved + backup created");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "logo");
      fd.append("setAsLogo", "true");
      const res = await ctx.adminFetch("/api/admin/media", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        ctx.notify(data.error || "Logo upload failed", "error");
      } else {
        setSettings((prev) => (prev ? { ...prev, logoUrl: data.file.url } : prev));
        ctx.notify("Logo uploaded & applied");
      }
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleAddLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await ctx.adminFetch("/api/admin/languages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newLangCode,
        name: newLangName,
        nativeName: newLangNative,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      ctx.notify(data.error || "Could not add language", "error");
    } else {
      setNewLangCode("");
      setNewLangName("");
      setNewLangNative("");
      ctx.notify(`Language "${data.language.name}" added`);
      load();
    }
  };

  const handleToggleLanguage = async (code: string, isEnabled: boolean) => {
    const res = await ctx.adminFetch("/api/admin/languages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, isEnabled }),
    });
    if (res.ok) {
      setLanguages((prev) =>
        prev.map((l) => (l.code === code ? { ...l, isEnabled } : l))
      );
      ctx.notify("Language updated");
    } else {
      const d = await res.json();
      ctx.notify(d.error || "Could not update language", "error");
    }
  };

  const handleDeleteLanguage = async (code: string) => {
    if (!window.confirm(`Delete language "${code}" and its translations?`)) return;
    const res = await ctx.adminFetch(`/api/admin/languages?code=${encodeURIComponent(code)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLanguages((prev) => prev.filter((l) => l.code !== code));
      ctx.notify("Language deleted");
    }
  };

  if (!settings) return <p className="text-sm text-ink-muted">Loading settings...</p>;

  // Convert ISO string to datetime-local value
  const deadlineLocal = settings.countdownDeadline
    ? settings.countdownDeadline.slice(0, 16)
    : "";

  return (
    <div className="space-y-8">
      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Branding & Accent Color */}
        <section className="card-minimal space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-ink">
              Branding &amp; Theme Accent
            </h2>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary whitespace-nowrap px-4 py-2 text-xs"
            >
              <Save className="h-3.5 w-3.5 shrink-0" />
              <span>{saving ? "Saving..." : "Save all settings"}</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="site-name" className="block text-xs font-medium text-ink">
                Site Name
              </label>
              <input
                id="site-name"
                type="text"
                required
                value={settings.siteName}
                onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink">Logo Image</label>
              <div className="mt-1 flex items-center gap-3">
                {settings.logoUrl && (
                  <img
                    src={settings.logoUrl}
                    alt="Current logo"
                    className="h-10 w-auto max-w-[120px] rounded border border-border bg-bg p-1 object-contain"
                  />
                )}
                <label className="btn-secondary cursor-pointer px-3 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingLogo ? "Uploading..." : "Upload logo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
                {settings.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, logoUrl: "" })}
                    className="text-xs text-ink-muted hover:text-accent"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Accent color picker */}
          <div>
            <label htmlFor="accent-hex" className="block text-xs font-medium text-ink">
              Festive Accent Color (updates design tokens across the whole site)
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <input
                type="color"
                aria-label="Pick accent color"
                value={settings.accentColor}
                onChange={(e) =>
                  setSettings({ ...settings, accentColor: e.target.value.toUpperCase() })
                }
                className="h-10 w-14 cursor-pointer rounded-control border border-border bg-surface p-1"
              />
              <input
                id="accent-hex"
                type="text"
                value={settings.accentColor}
                onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                className="input-field w-32 font-mono text-xs"
              />
              <div className="flex flex-wrap gap-2">
                {ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setSettings({ ...settings, accentColor: preset.hex })}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-3 py-1 text-xs text-ink hover:border-ink"
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: preset.hex }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Checkout, Sample Video, Countdown & Analytics */}
        <section className="card-minimal space-y-4 p-6">
          <h2 className="font-display text-lg font-semibold text-ink">
            Checkout, Video, Countdown &amp; Analytics
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="checkout-url" className="block text-xs font-medium text-ink">
                Checkout Payment Link (Stripe / PayPal URL — leave empty to email payment details)
              </label>
              <input
                id="checkout-url"
                type="url"
                value={settings.checkoutUrl}
                onChange={(e) => setSettings({ ...settings, checkoutUrl: e.target.value })}
                placeholder="https://buy.stripe.com/..."
                className="input-field mt-1"
              />
            </div>

            <div>
              <label htmlFor="analytics-id" className="block text-xs font-medium text-ink">
                Analytics Measurement ID (loaded ONLY after cookie consent)
              </label>
              <input
                id="analytics-id"
                type="text"
                value={settings.analyticsId}
                onChange={(e) => setSettings({ ...settings, analyticsId: e.target.value })}
                placeholder="G-XXXXXXXXXX"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label htmlFor="sample-video-url" className="block text-xs font-medium text-ink">
                Sample Video URL (YouTube, Vimeo, or direct MP4)
              </label>
              <input
                id="sample-video-url"
                type="url"
                value={settings.sampleVideoUrl}
                onChange={(e) => setSettings({ ...settings, sampleVideoUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="input-field mt-1"
              />
            </div>

            <div>
              <label htmlFor="countdown-deadline" className="block text-xs font-medium text-ink">
                Order Countdown Deadline (UTC)
              </label>
              <input
                id="countdown-deadline"
                type="datetime-local"
                value={deadlineLocal}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    countdownDeadline: e.target.value ? `${e.target.value}:00Z` : "",
                  })
                }
                className="input-field mt-1"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 pt-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={settings.announcementEnabled}
              onChange={(e) =>
                setSettings({ ...settings, announcementEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-accent"
            />
            Show top announcement bar on public pages
          </label>
        </section>

        {/* Contact & Social Links */}
        <section className="card-minimal space-y-4 p-6">
          <h2 className="font-display text-lg font-semibold text-ink">
            Contact Details &amp; Social Links (Footer &amp; Contact Page)
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-ink">Contact Email</label>
              <input
                type="email"
                value={settings.contactEmail}
                onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Phone (optional)</label>
              <input
                type="text"
                value={settings.contactPhone}
                onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Address (optional)</label>
              <input
                type="text"
                value={settings.contactAddress}
                onChange={(e) => setSettings({ ...settings, contactAddress: e.target.value })}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink">Instagram URL</label>
              <input
                type="url"
                value={settings.socialInstagram}
                onChange={(e) =>
                  setSettings({ ...settings, socialInstagram: e.target.value })
                }
                placeholder="https://instagram.com/..."
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">Facebook URL</label>
              <input
                type="url"
                value={settings.socialFacebook}
                onChange={(e) => setSettings({ ...settings, socialFacebook: e.target.value })}
                placeholder="https://facebook.com/..."
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">YouTube URL</label>
              <input
                type="url"
                value={settings.socialYoutube}
                onChange={(e) => setSettings({ ...settings, socialYoutube: e.target.value })}
                placeholder="https://youtube.com/..."
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">TikTok URL</label>
              <input
                type="url"
                value={settings.socialTiktok}
                onChange={(e) => setSettings({ ...settings, socialTiktok: e.target.value })}
                placeholder="https://tiktok.com/..."
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              <span>{saving ? "Saving..." : "Save all settings"}</span>
            </button>
          </div>
        </section>
      </form>

      {/* Languages Manager */}
      <section className="card-minimal space-y-5 p-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">Languages (i18n)</h2>
          <p className="text-xs text-ink-muted">
            Add new languages anytime. Missing translations automatically fall back to English.
          </p>
        </div>

        <div className="divide-y divide-border rounded-control border border-border">
          {languages.map((lang) => (
            <div
              key={lang.code}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div>
                <span className="font-semibold text-ink">{lang.nativeName}</span>
                <span className="ml-2 text-xs text-ink-muted">
                  ({lang.name} · /{lang.code})
                </span>
                {lang.isDefault && (
                  <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-gold">
                    Default
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={lang.isEnabled}
                    disabled={lang.isDefault}
                    onChange={(e) => handleToggleLanguage(lang.code, e.target.checked)}
                    className="h-4 w-4 accent-accent"
                  />
                  Enabled
                </label>
                {!lang.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleDeleteLanguage(lang.code)}
                    aria-label={`Delete ${lang.name}`}
                    className="rounded p-1.5 text-ink-muted hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddLanguage} className="grid gap-3 pt-2 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Code (e.g. ta, fr)"
            value={newLangCode}
            onChange={(e) => setNewLangCode(e.target.value)}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="English name (e.g. Tamil)"
            value={newLangName}
            onChange={(e) => setNewLangName(e.target.value)}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Native name (e.g. தமிழ்)"
            value={newLangNative}
            onChange={(e) => setNewLangNative(e.target.value)}
            className="input-field"
          />
          <button type="submit" className="btn-primary text-xs">
            <Plus className="h-4 w-4" />
            <span>Add language</span>
          </button>
        </form>
      </section>
    </div>
  );
}
