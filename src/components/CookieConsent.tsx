"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { UiStrings } from "@/lib/default-content";

const CONSENT_KEY = "ss_cookie_consent_v1";

interface ConsentState {
  essential: true;
  analytics: boolean;
  decidedAt: string;
}

interface CookieConsentProps {
  ui: UiStrings;
  analyticsId: string;
}

export function CookieConsentAndAnalytics({ ui, analyticsId }: CookieConsentProps) {
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [consent, setConsent] = useState<ConsentState | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ConsentState;
        setConsent(parsed);
        setAnalyticsEnabled(Boolean(parsed.analytics));
        setVisible(false);
      } else {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  // Dynamically load analytics script ONLY after explicit consent and when analyticsId is configured
  useEffect(() => {
    const cleanId = analyticsId.trim();
    if (!consent?.analytics || !cleanId) return;
    if (!/^[A-Za-z0-9-]+$/.test(cleanId)) return;

    const scriptId = "ss-analytics-script";
    if (document.getElementById(scriptId)) return;

    const script = document.createElement("script");
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`;
    document.head.appendChild(script);

    const inline = document.createElement("script");
    inline.id = "ss-analytics-init";
    inline.textContent = `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${cleanId}', { anonymize_ip: true });`;
    document.head.appendChild(inline);
  }, [consent, analyticsId]);

  const saveDecision = (allowAnalytics: boolean) => {
    const next: ConsentState = {
      essential: true,
      analytics: allowAnalytics,
      decidedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }
    setConsent(next);
    setAnalyticsEnabled(allowAnalytics);
    setVisible(false);
    setCustomizing(false);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Cookie preferences"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-2xl rounded-card border border-border bg-surface p-5 shadow-lifted md:bottom-6"
    >
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold"
          aria-hidden="true"
        >
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div className="flex-1">
          <h2 className="font-sans text-sm font-semibold text-ink">{ui.cookieTitle}</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {ui.cookieDescription}
          </p>

          {customizing && (
            <div className="mt-4 space-y-3 rounded-control border border-border bg-bg p-3.5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-ink">{ui.cookieEssentialLabel}</p>
                  <p className="text-xs text-ink-muted">{ui.cookieEssentialDesc}</p>
                </div>
                <input
                  type="checkbox"
                  checked
                  disabled
                  aria-label={ui.cookieEssentialLabel}
                  className="h-4 w-4 accent-accent"
                />
              </div>
              <div className="border-t border-border pt-3">
                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-ink">{ui.cookieAnalyticsLabel}</p>
                    <p className="text-xs text-ink-muted">{ui.cookieAnalyticsDesc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={analyticsEnabled}
                    onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                    className="h-4 w-4 accent-accent"
                  />
                </label>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => saveDecision(true)}
              className="btn-primary px-4 py-2 text-xs"
            >
              {ui.cookieAccept}
            </button>
            <button
              type="button"
              onClick={() => saveDecision(false)}
              className="btn-secondary px-4 py-2 text-xs"
            >
              {ui.cookieReject}
            </button>
            {customizing ? (
              <button
                type="button"
                onClick={() => saveDecision(analyticsEnabled)}
                className="rounded-control px-3 py-2 text-xs font-semibold text-accent underline underline-offset-4 hover:opacity-80"
              >
                {ui.cookieSave}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCustomizing(true)}
                className="rounded-control px-3 py-2 text-xs font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
              >
                {ui.cookieCustomize}
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
