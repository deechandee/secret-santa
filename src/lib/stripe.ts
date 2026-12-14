import Stripe from "stripe";
import { decryptSecret } from "./crypto";
import { getSiteSettings } from "./content";

// Currencies where Stripe expects whole units instead of cents
const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

export function toStripeAmount(price: number, currency: string): number {
  const code = (currency || "USD").toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) {
    return Math.round(price);
  }
  return Math.round(price * 100);
}

export async function getConfiguredStripeClient(): Promise<{
  stripe: Stripe;
  mode: "live" | "test";
  webhookSecret: string;
} | null> {
  const settings = await getSiteSettings();
  if (!settings.stripeEnabled) return null;
  const secretKey = decryptSecret(settings.stripeSecretKeyEnc);
  if (!secretKey) return null;

  const stripe = new Stripe(secretKey);
  const mode = secretKey.startsWith("sk_live_") ? "live" : "test";
  const webhookSecret = decryptSecret(settings.stripeWebhookSecEnc);
  return { stripe, mode, webhookSecret };
}
