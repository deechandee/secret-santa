import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/content";
import { sendSiteEmail } from "@/lib/mailer";
import { getConfiguredStripeClient } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  const stripeConfig = await getConfiguredStripeClient();
  if (!stripeConfig) {
    return NextResponse.json({ error: "Stripe is not enabled" }, { status: 400 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature || !stripeConfig.webhookSecret) {
    return NextResponse.json(
      { error: "Missing webhook signature or secret" },
      { status: 400 }
    );
  }

  const rawBody = await request.text();
  let event: Stripe.Event;
  try {
    event = stripeConfig.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      stripeConfig.webhookSecret
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid Stripe signature" },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderNumber = session.metadata?.orderNumber || session.client_reference_id;
    if (orderNumber) {
      const order = await prisma.order
        .update({
          where: { orderNumber },
          data: {
            paymentStatus: "paid",
            stripeSessionId: session.id,
          },
        })
        .catch(() => null);

      if (order) {
        const settings = await getSiteSettings();
        await sendSiteEmail({
          to: order.parentEmail,
          subject: `Payment confirmed for your ${settings.siteName} order (${order.orderNumber})`,
          text: `Hi ${order.parentName},\n\nWe have received your payment for order ${order.orderNumber} (${order.productNameSnapshot}). Our workshop will begin preparing your personalized Santa greeting right away!\n\nWarm holiday wishes,\n${settings.siteName} Team`,
        }).catch(() => {});
      }
    }
  } else if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    if (charge.payment_intent) {
      const sessions = await stripeConfig.stripe.checkout.sessions
        .list({ payment_intent: String(charge.payment_intent), limit: 1 })
        .catch(() => null);
      const sess = sessions?.data[0];
      const orderNumber = sess?.metadata?.orderNumber || sess?.client_reference_id;
      if (orderNumber) {
        await prisma.order
          .update({
            where: { orderNumber },
            data: { paymentStatus: "refunded", status: "refunded" },
          })
          .catch(() => {});
      }
    }
  }

  return NextResponse.json({ received: true });
}
