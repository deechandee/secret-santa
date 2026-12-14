import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { encryptSecret, maskSecret } from "@/lib/crypto";
import { getBaseUrl, getSiteSettings } from "@/lib/content";
import { PHP_MAIL_RELAY_SNIPPET } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";

const OptionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === "" || /^https?:\/\//i.test(v),
    "Must be empty or start with http:// or https://"
  );

const UpdateIntegrationsSchema = z.object({
  // Stripe
  stripeEnabled: z.boolean().optional(),
  stripePublishableKey: z.string().trim().max(250).optional(),
  stripeSecretKey: z.string().trim().max(250).optional(),
  clearStripeSecretKey: z.boolean().optional(),
  stripeWebhookSecret: z.string().trim().max(250).optional(),
  clearStripeWebhookSecret: z.boolean().optional(),
  checkoutUrl: OptionalUrl.optional(),

  // Mail / PHP Mail / SMTP
  mailEnabled: z.boolean().optional(),
  mailTransport: z.enum(["smtp", "php_relay", "sendmail"]).optional(),
  mailFromName: z.string().trim().min(1).max(80).optional(),
  mailFromEmail: z.string().trim().email("Valid sender email required").max(180).optional(),
  mailAdminEmail: z
    .string()
    .trim()
    .email("Valid admin notification email required")
    .max(180)
    .optional()
    .or(z.literal("")),
  smtpHost: z.string().trim().max(200).optional(),
  smtpPort: z.number().int().min(1).max(65535).optional(),
  smtpSecure: z.boolean().optional(),
  smtpUser: z.string().trim().max(180).optional(),
  smtpPass: z.string().trim().max(250).optional(),
  clearSmtpPass: z.boolean().optional(),
  phpMailRelayUrl: OptionalUrl.optional(),
  phpMailRelaySecret: z.string().trim().max(250).optional(),
  clearPhpMailRelaySecret: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const settings = await getSiteSettings();
  const baseUrl = getBaseUrl();

  return NextResponse.json({
    stripe: {
      stripeEnabled: settings.stripeEnabled,
      stripePublishableKey: settings.stripePublishableKey,
      hasStripeSecretKey: Boolean(settings.stripeSecretKeyEnc),
      stripeSecretKeyMasked: maskSecret(settings.stripeSecretKeyEnc),
      hasStripeWebhookSecret: Boolean(settings.stripeWebhookSecEnc),
      stripeWebhookSecretMasked: maskSecret(settings.stripeWebhookSecEnc),
      checkoutUrl: settings.checkoutUrl,
      webhookEndpointUrl: `${baseUrl}/api/webhooks/stripe`,
    },
    mail: {
      mailEnabled: settings.mailEnabled,
      mailTransport: settings.mailTransport || "smtp",
      mailFromName: settings.mailFromName || settings.siteName || "Santaroo",
      mailFromEmail: settings.mailFromEmail || "noreply@santaroo.com.au",
      mailAdminEmail: settings.mailAdminEmail || settings.contactEmail || "",
      smtpHost: settings.smtpHost,
      smtpPort: settings.smtpPort || 587,
      smtpSecure: settings.smtpSecure,
      smtpUser: settings.smtpUser,
      hasSmtpPass: Boolean(settings.smtpPassEnc),
      smtpPassMasked: maskSecret(settings.smtpPassEnc),
      phpMailRelayUrl: settings.phpMailRelayUrl,
      hasPhpMailRelaySecret: Boolean(settings.phpMailRelaySecEnc),
      phpMailRelaySecretMasked: maskSecret(settings.phpMailRelaySecEnc),
      phpMailRelaySnippet: PHP_MAIL_RELAY_SNIPPET,
    },
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = UpdateIntegrationsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid integration settings" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const current = await getSiteSettings();

  // Basic key prefix check for Stripe keys if provided
  if (
    d.stripePublishableKey &&
    !d.stripePublishableKey.startsWith("pk_test_") &&
    !d.stripePublishableKey.startsWith("pk_live_")
  ) {
    return NextResponse.json(
      { error: "Stripe Publishable Key should start with pk_test_ or pk_live_." },
      { status: 400 }
    );
  }
  if (
    d.stripeSecretKey &&
    !d.stripeSecretKey.startsWith("sk_test_") &&
    !d.stripeSecretKey.startsWith("sk_live_") &&
    !d.stripeSecretKey.startsWith("rk_")
  ) {
    return NextResponse.json(
      { error: "Stripe Secret Key should start with sk_test_, sk_live_, or rk_." },
      { status: 400 }
    );
  }

  const nextSecretEnc = d.clearStripeSecretKey
    ? ""
    : d.stripeSecretKey
    ? encryptSecret(d.stripeSecretKey)
    : current.stripeSecretKeyEnc;

  if (d.stripeEnabled && !nextSecretEnc) {
    return NextResponse.json(
      { error: "Please enter a Stripe Secret Key before enabling Stripe Gateway." },
      { status: 400 }
    );
  }

  await createContentBackup("Before updating Payments & Email settings");

  const updateData: Record<string, unknown> = {};
  if (d.stripeEnabled !== undefined) updateData.stripeEnabled = d.stripeEnabled;
  if (d.stripePublishableKey !== undefined)
    updateData.stripePublishableKey = d.stripePublishableKey;
  if (d.clearStripeSecretKey) updateData.stripeSecretKeyEnc = "";
  else if (d.stripeSecretKey) updateData.stripeSecretKeyEnc = encryptSecret(d.stripeSecretKey);

  if (d.clearStripeWebhookSecret) updateData.stripeWebhookSecEnc = "";
  else if (d.stripeWebhookSecret)
    updateData.stripeWebhookSecEnc = encryptSecret(d.stripeWebhookSecret);

  if (d.checkoutUrl !== undefined) updateData.checkoutUrl = d.checkoutUrl;

  if (d.mailEnabled !== undefined) updateData.mailEnabled = d.mailEnabled;
  if (d.mailTransport !== undefined) updateData.mailTransport = d.mailTransport;
  if (d.mailFromName !== undefined) updateData.mailFromName = d.mailFromName;
  if (d.mailFromEmail !== undefined) updateData.mailFromEmail = d.mailFromEmail;
  if (d.mailAdminEmail !== undefined) updateData.mailAdminEmail = d.mailAdminEmail;
  if (d.smtpHost !== undefined) updateData.smtpHost = d.smtpHost;
  if (d.smtpPort !== undefined) updateData.smtpPort = d.smtpPort;
  if (d.smtpSecure !== undefined) updateData.smtpSecure = d.smtpSecure;
  if (d.smtpUser !== undefined) updateData.smtpUser = d.smtpUser;
  if (d.clearSmtpPass) updateData.smtpPassEnc = "";
  else if (d.smtpPass) updateData.smtpPassEnc = encryptSecret(d.smtpPass);

  if (d.phpMailRelayUrl !== undefined) updateData.phpMailRelayUrl = d.phpMailRelayUrl;
  if (d.clearPhpMailRelaySecret) updateData.phpMailRelaySecEnc = "";
  else if (d.phpMailRelaySecret)
    updateData.phpMailRelaySecEnc = encryptSecret(d.phpMailRelaySecret);

  await prisma.siteSetting.update({
    where: { id: "singleton" },
    data: updateData,
  });

  return NextResponse.json({ ok: true });
}
