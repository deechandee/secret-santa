"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  CreditCard,
  Mail,
  Save,
  Send,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type { AdminContextProps } from "./AdminShell";

interface IntegrationsState {
  stripe: {
    stripeEnabled: boolean;
    stripePublishableKey: string;
    hasStripeSecretKey: boolean;
    stripeSecretKeyMasked: string;
    hasStripeWebhookSecret: boolean;
    stripeWebhookSecretMasked: string;
    checkoutUrl: string;
    webhookEndpointUrl: string;
  };
  mail: {
    mailEnabled: boolean;
    mailTransport: "smtp" | "php_relay" | "sendmail";
    mailFromName: string;
    mailFromEmail: string;
    mailAdminEmail: string;
    smtpHost: string;
    smtpPort: number;
    smtpSecure: boolean;
    smtpUser: string;
    hasSmtpPass: boolean;
    smtpPassMasked: string;
    phpMailRelayUrl: string;
    hasPhpMailRelaySecret: boolean;
    phpMailRelaySecretMasked: string;
    phpMailRelaySnippet: string;
  };
}

export function PaymentsEmailTab({ ctx }: { ctx: AdminContextProps }) {
  const [data, setData] = useState<IntegrationsState | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingStripe, setSavingStripe] = useState(false);
  const [savingMail, setSavingMail] = useState(false);
  const [testingStripe, setTestingStripe] = useState(false);
  const [testingMail, setTestingMail] = useState(false);

  // Secret write-only inputs (never pre-populated with plaintext)
  const [newStripeSecret, setNewStripeSecret] = useState("");
  const [newStripeWebhook, setNewStripeWebhook] = useState("");
  const [newSmtpPass, setNewSmtpPass] = useState("");
  const [newRelaySecret, setNewRelaySecret] = useState("");
  const [testEmailTo, setTestEmailTo] = useState("");
  const [showPhpSnippet, setShowPhpSnippet] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ctx.adminFetch("/api/admin/integrations");
      const json = await res.json();
      setData(json);
      if (json?.mail?.mailAdminEmail && !testEmailTo) {
        setTestEmailTo(json.mail.mailAdminEmail);
      }
    } catch {
      ctx.notify("Failed to load payment & email settings", "error");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    ctx.notify("Copied to clipboard");
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSaveStripe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setSavingStripe(true);
    try {
      const res = await ctx.adminFetch("/api/admin/integrations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stripeEnabled: data.stripe.stripeEnabled,
          stripePublishableKey: data.stripe.stripePublishableKey,
          ...(newStripeSecret.trim() ? { stripeSecretKey: newStripeSecret.trim() } : {}),
          ...(newStripeWebhook.trim()
            ? { stripeWebhookSecret: newStripeWebhook.trim() }
            : {}),
          checkoutUrl: data.stripe.checkoutUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        ctx.notify(json.error || "Could not save Stripe settings", "error");
      } else {
        setNewStripeSecret("");
        setNewStripeWebhook("");
        ctx.notify("Stripe Gateway settings saved (keys encrypted)");
        await load();
      }
    } finally {
      setSavingStripe(false);
    }
  };

  const handleClearSecret = async (
    field: "clearStripeSecretKey" | "clearStripeWebhookSecret" | "clearSmtpPass" | "clearPhpMailRelaySecret"
  ) => {
    const res = await ctx.adminFetch("/api/admin/integrations", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        [field]: true,
        ...(field === "clearStripeSecretKey" ? { stripeEnabled: false } : {}),
      }),
    });
    if (res.ok) {
      ctx.notify("Stored secret cleared");
      await load();
    }
  };

  const handleTestStripe = async () => {
    setTestingStripe(true);
    try {
      const res = await ctx.adminFetch("/api/admin/test-stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(newStripeSecret.trim() ? { stripeSecretKey: newStripeSecret.trim() } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        ctx.notify(json.error || "Stripe connection failed", "error");
      } else {
        ctx.notify(
          `Stripe connected (${json.mode} · Currencies: ${(json.currencies || []).join(", ")})`
        );
      }
    } finally {
      setTestingStripe(false);
    }
  };

  const handleSaveMail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setSavingMail(true);
    try {
      const res = await ctx.adminFetch("/api/admin/integrations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mailEnabled: data.mail.mailEnabled,
          mailTransport: data.mail.mailTransport,
          mailFromName: data.mail.mailFromName,
          mailFromEmail: data.mail.mailFromEmail,
          mailAdminEmail: data.mail.mailAdminEmail,
          smtpHost: data.mail.smtpHost,
          smtpPort: Number(data.mail.smtpPort) || 587,
          smtpSecure: data.mail.smtpSecure,
          smtpUser: data.mail.smtpUser,
          ...(newSmtpPass.trim() ? { smtpPass: newSmtpPass.trim() } : {}),
          phpMailRelayUrl: data.mail.phpMailRelayUrl,
          ...(newRelaySecret.trim() ? { phpMailRelaySecret: newRelaySecret.trim() } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        ctx.notify(json.error || "Could not save email settings", "error");
      } else {
        setNewSmtpPass("");
        setNewRelaySecret("");
        ctx.notify("Email settings saved");
        await load();
      }
    } finally {
      setSavingMail(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmailTo.trim()) {
      ctx.notify("Enter a recipient email address to test", "error");
      return;
    }
    setTestingMail(true);
    try {
      const res = await ctx.adminFetch("/api/admin/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testEmailTo.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        ctx.notify(json.error || "Test email failed", "error");
      } else {
        ctx.notify(`Test email sent from ${json.from} via ${json.transport}!`);
      }
    } finally {
      setTestingMail(false);
    }
  };

  if (loading || !data) {
    return <p className="text-sm text-ink-muted">Loading payment &amp; email configuration...</p>;
  }

  return (
    <div className="space-y-8">
      {/* STRIPE PAYMENT GATEWAY */}
      <form onSubmit={handleSaveStripe} className="card-minimal space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              <CreditCard className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Stripe Payment Gateway
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Enter your Stripe API keys and toggle enabled to accept live or test card
                payments directly via Stripe Checkout. Secret keys are encrypted at rest with
                AES-256-GCM.
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-border bg-bg px-4 py-2 text-xs font-semibold text-ink">
            <input
              type="checkbox"
              checked={data.stripe.stripeEnabled}
              onChange={(e) =>
                setData({
                  ...data,
                  stripe: { ...data.stripe, stripeEnabled: e.target.checked },
                })
              }
              className="h-4 w-4 accent-accent"
            />
            <span>{data.stripe.stripeEnabled ? "Stripe Enabled" : "Stripe Disabled"}</span>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="stripe-pk" className="block text-xs font-medium text-ink">
              Publishable Key (`pk_test_...` or `pk_live_...`)
            </label>
            <input
              id="stripe-pk"
              type="text"
              value={data.stripe.stripePublishableKey}
              onChange={(e) =>
                setData({
                  ...data,
                  stripe: { ...data.stripe, stripePublishableKey: e.target.value },
                })
              }
              placeholder="pk_live_..."
              className="input-field mt-1 font-mono text-xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="stripe-sk" className="block text-xs font-medium text-ink">
                Secret Key (`sk_test_...` or `sk_live_...`)
              </label>
              {data.stripe.hasStripeSecretKey && (
                <button
                  type="button"
                  onClick={() => handleClearSecret("clearStripeSecretKey")}
                  className="text-[11px] font-medium text-red-700 hover:underline"
                >
                  Clear saved key
                </button>
              )}
            </div>
            <input
              id="stripe-sk"
              type="password"
              autoComplete="new-password"
              value={newStripeSecret}
              onChange={(e) => setNewStripeSecret(e.target.value)}
              placeholder={
                data.stripe.hasStripeSecretKey
                  ? `Saved (${data.stripe.stripeSecretKeyMasked}) — enter to replace`
                  : "sk_live_..."
              }
              className="input-field mt-1 font-mono text-xs"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="stripe-whsec" className="block text-xs font-medium text-ink">
                Webhook Signing Secret (`whsec_...`)
              </label>
              {data.stripe.hasStripeWebhookSecret && (
                <button
                  type="button"
                  onClick={() => handleClearSecret("clearStripeWebhookSecret")}
                  className="text-[11px] font-medium text-red-700 hover:underline"
                >
                  Clear saved secret
                </button>
              )}
            </div>
            <input
              id="stripe-whsec"
              type="password"
              autoComplete="new-password"
              value={newStripeWebhook}
              onChange={(e) => setNewStripeWebhook(e.target.value)}
              placeholder={
                data.stripe.hasStripeWebhookSecret
                  ? `Saved (${data.stripe.stripeWebhookSecretMasked}) — enter to replace`
                  : "whsec_..."
              }
              className="input-field mt-1 font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink">
              Webhook Endpoint URL (paste into Stripe Dashboard → Webhooks)
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={data.stripe.webhookEndpointUrl}
                className="input-field bg-bg font-mono text-xs text-ink-muted"
              />
              <button
                type="button"
                onClick={() => copyText("webhook", data.stripe.webhookEndpointUrl)}
                className="btn-secondary shrink-0 px-3 py-3 text-xs"
                aria-label="Copy webhook URL"
              >
                {copiedKey === "webhook" ? (
                  <Check className="h-4 w-4 text-emerald-700" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              Listen for events: <code>checkout.session.completed</code> and{" "}
              <code>charge.refunded</code>.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="fallback-checkout-url" className="block text-xs font-medium text-ink">
            Fallback Payment Link URL (optional — used only when Stripe Gateway is disabled)
          </label>
          <input
            id="fallback-checkout-url"
            type="url"
            value={data.stripe.checkoutUrl}
            onChange={(e) =>
              setData({
                ...data,
                stripe: { ...data.stripe, checkoutUrl: e.target.value },
              })
            }
            placeholder="https://buy.stripe.com/..."
            className="input-field mt-1 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="submit" disabled={savingStripe} className="btn-primary text-xs">
            <Save className="h-4 w-4" />
            <span>{savingStripe ? "Saving..." : "Save Stripe Settings"}</span>
          </button>
          <button
            type="button"
            disabled={testingStripe}
            onClick={handleTestStripe}
            className="btn-secondary text-xs"
          >
            <Zap className="h-4 w-4 text-accent" />
            <span>{testingStripe ? "Testing..." : "Test Stripe Connection"}</span>
          </button>
          {data.stripe.hasStripeSecretKey && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Secret key stored ({data.stripe.stripeSecretKeyMasked})
            </span>
          )}
        </div>
      </form>

      {/* EMAIL / PHP MAIL / SMTP SETUP */}
      <form onSubmit={handleSaveMail} className="card-minimal space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F4EA] text-[#102C19]">
              <Mail className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Transactional Email &amp; PHP Mail Setup
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Sends order confirmations, contact alerts, and private in-memory photo
                attachments from <strong>{data.mail.mailFromEmail}</strong> (zero customer
                photos stored on server).
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-border bg-bg px-4 py-2 text-xs font-semibold text-ink">
            <input
              type="checkbox"
              checked={data.mail.mailEnabled}
              onChange={(e) =>
                setData({
                  ...data,
                  mail: { ...data.mail, mailEnabled: e.target.checked },
                })
              }
              className="h-4 w-4 accent-accent"
            />
            <span>{data.mail.mailEnabled ? "Email Enabled" : "Email Disabled"}</span>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="mail-from-name" className="block text-xs font-medium text-ink">
              Sender Name
            </label>
            <input
              id="mail-from-name"
              type="text"
              required
              value={data.mail.mailFromName}
              onChange={(e) =>
                setData({
                  ...data,
                  mail: { ...data.mail, mailFromName: e.target.value },
                })
              }
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="mail-from-email" className="block text-xs font-medium text-ink">
              Sender Email (From)
            </label>
            <input
              id="mail-from-email"
              type="email"
              required
              value={data.mail.mailFromEmail}
              onChange={(e) =>
                setData({
                  ...data,
                  mail: { ...data.mail, mailFromEmail: e.target.value },
                })
              }
              placeholder="noreply@santaroo.com.au"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="mail-admin-email" className="block text-xs font-medium text-ink">
              Production / Admin Inbox (receives new orders &amp; photos)
            </label>
            <input
              id="mail-admin-email"
              type="email"
              value={data.mail.mailAdminEmail}
              onChange={(e) =>
                setData({
                  ...data,
                  mail: { ...data.mail, mailAdminEmail: e.target.value },
                })
              }
              placeholder="hello@santaroo.com.au"
              className="input-field mt-1"
            />
          </div>
        </div>

        <div>
          <label htmlFor="mail-transport" className="block text-xs font-medium text-ink">
            Delivery Method
          </label>
          <select
            id="mail-transport"
            value={data.mail.mailTransport}
            onChange={(e) =>
              setData({
                ...data,
                mail: {
                  ...data.mail,
                  mailTransport: e.target.value as "smtp" | "php_relay" | "sendmail",
                },
              })
            }
            className="input-field mt-1 max-w-md"
          >
            <option value="smtp">SMTP Server (cPanel / Zoho / Google / Brevo / Resend)</option>
            <option value="php_relay">PHP mail() Relay Endpoint (cPanel / PHP Hosting)</option>
            <option value="sendmail">Local Sendmail (/usr/sbin/sendmail on VPS)</option>
          </select>
        </div>

        {/* SMTP Fields */}
        {data.mail.mailTransport === "smtp" && (
          <div className="grid gap-4 rounded-control border border-border bg-bg/60 p-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink">SMTP Host</label>
              <input
                type="text"
                value={data.mail.smtpHost}
                onChange={(e) =>
                  setData({
                    ...data,
                    mail: { ...data.mail, smtpHost: e.target.value },
                  })
                }
                placeholder="mail.santaroo.com.au"
                className="input-field mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink">SMTP Port</label>
                <input
                  type="number"
                  value={data.mail.smtpPort}
                  onChange={(e) =>
                    setData({
                      ...data,
                      mail: { ...data.mail, smtpPort: Number(e.target.value) || 587 },
                    })
                  }
                  className="input-field mt-1"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={data.mail.smtpSecure}
                    onChange={(e) =>
                      setData({
                        ...data,
                        mail: { ...data.mail, smtpSecure: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-accent"
                  />
                  SSL/TLS (465)
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">SMTP Username</label>
              <input
                type="text"
                value={data.mail.smtpUser}
                onChange={(e) =>
                  setData({
                    ...data,
                    mail: { ...data.mail, smtpUser: e.target.value },
                  })
                }
                placeholder="noreply@santaroo.com.au"
                className="input-field mt-1"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-ink">SMTP Password</label>
                {data.mail.hasSmtpPass && (
                  <button
                    type="button"
                    onClick={() => handleClearSecret("clearSmtpPass")}
                    className="text-[11px] font-medium text-red-700 hover:underline"
                  >
                    Clear saved
                  </button>
                )}
              </div>
              <input
                type="password"
                autoComplete="new-password"
                value={newSmtpPass}
                onChange={(e) => setNewSmtpPass(e.target.value)}
                placeholder={
                  data.mail.hasSmtpPass
                    ? `Saved (${data.mail.smtpPassMasked}) — enter to replace`
                    : "SMTP password"
                }
                className="input-field mt-1"
              />
            </div>
          </div>
        )}

        {/* PHP Mail Relay Fields */}
        {data.mail.mailTransport === "php_relay" && (
          <div className="space-y-4 rounded-control border border-border bg-bg/60 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink">
                  PHP Mail Relay URL
                </label>
                <input
                  type="url"
                  value={data.mail.phpMailRelayUrl}
                  onChange={(e) =>
                    setData({
                      ...data,
                      mail: { ...data.mail, phpMailRelayUrl: e.target.value },
                    })
                  }
                  placeholder="https://santaroo.com.au/mail-relay.php"
                  className="input-field mt-1 font-mono text-xs"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-ink">
                    Relay Bearer Secret Token
                  </label>
                  {data.mail.hasPhpMailRelaySecret && (
                    <button
                      type="button"
                      onClick={() => handleClearSecret("clearPhpMailRelaySecret")}
                      className="text-[11px] font-medium text-red-700 hover:underline"
                    >
                      Clear saved
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newRelaySecret}
                  onChange={(e) => setNewRelaySecret(e.target.value)}
                  placeholder={
                    data.mail.hasPhpMailRelaySecret
                      ? `Saved (${data.mail.phpMailRelaySecretMasked}) — enter to replace`
                      : "Shared secret token"
                  }
                  className="input-field mt-1 font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPhpSnippet((v) => !v)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>
                  {showPhpSnippet ? "Hide mail-relay.php script" : "View ready-to-upload mail-relay.php"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => copyText("php", data.mail.phpMailRelaySnippet)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {copiedKey === "php" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>Copy PHP script</span>
              </button>
            </div>

            {showPhpSnippet && (
              <pre className="max-h-64 overflow-auto rounded-control border border-border bg-ink p-4 text-[11px] leading-relaxed text-white">
                {data.mail.phpMailRelaySnippet}
              </pre>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
          <button type="submit" disabled={savingMail} className="btn-primary text-xs">
            <Save className="h-4 w-4" />
            <span>{savingMail ? "Saving..." : "Save Email Settings"}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="email"
              value={testEmailTo}
              onChange={(e) => setTestEmailTo(e.target.value)}
              placeholder="test@example.com"
              aria-label="Test email recipient"
              className="input-field w-56 py-2 text-xs"
            />
            <button
              type="button"
              disabled={testingMail}
              onClick={handleTestEmail}
              className="btn-secondary py-2 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{testingMail ? "Sending..." : "Send Test Email"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Privacy Architecture Reminder */}
      <div className="card-minimal flex items-start gap-3 border-[#257A05]/30 bg-[#EEF9F1]/60 p-5 text-xs text-ink">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#257A05]" />
        <div>
          <p className="font-semibold text-[#102C19]">
            Zero Server Photo Storage Active
          </p>
          <p className="mt-1 leading-relaxed text-ink-muted">
            To uphold Santaroo&apos;s homepage privacy guarantee, customer order photos are
            validated strictly in memory and forwarded directly as email attachments to your{" "}
            <strong>Production / Admin Inbox</strong> — they are never written to server disk or
            stored in the database. Make sure Email is enabled above before taking photo orders.
          </p>
        </div>
      </div>
    </div>
  );
}
