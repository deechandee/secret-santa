import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { requireAdminApi } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { getSiteSettings } from "@/lib/content";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const settings = await getSiteSettings();
  const keyToTest =
    (typeof body.stripeSecretKey === "string" && body.stripeSecretKey.trim()) ||
    decryptSecret(settings.stripeSecretKeyEnc);

  if (!keyToTest) {
    return NextResponse.json(
      { error: "No Stripe Secret Key configured to test." },
      { status: 400 }
    );
  }

  try {
    const stripe = new Stripe(keyToTest);
    const balance = await stripe.balance.retrieve();
    const mode = keyToTest.startsWith("sk_live_") ? "Live Mode" : "Test Mode";
    const currencies = balance.available.map((b) => b.currency.toUpperCase());
    return NextResponse.json({
      ok: true,
      mode,
      currencies: currencies.length ? currencies : ["USD"],
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Stripe rejected key: ${err.message}`
            : "Could not connect to Stripe.",
      },
      { status: 400 }
    );
  }
}
