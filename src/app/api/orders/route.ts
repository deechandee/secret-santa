import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { buildLocalePath, getBaseUrl, getSiteSettings } from "@/lib/content";
import { sendSiteEmail, type EmailAttachment } from "@/lib/mailer";
import { getConfiguredStripeClient, toStripeAmount } from "@/lib/stripe";
import { validateImageInMemory } from "@/lib/uploads";

const ChildSchema = z.object({
  name: z.string().trim().min(1, "Child name is required").max(80),
  age: z.string().trim().max(20).optional().default(""),
  note: z.string().trim().max(300).optional().default(""),
});

const OrderPayloadSchema = z.object({
  productId: z.string().min(1),
  languageCode: z.string().trim().min(2).max(10).optional().default("en"),
  children: z.array(ChildSchema).min(1).max(5),
  specialMessage: z.string().trim().max(1000).optional().default(""),
  parentName: z.string().trim().min(1, "Parent name is required").max(120),
  parentEmail: z.string().trim().email("Valid email address is required").max(180),
});

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SR-${year}-${suffix}`;
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let rawPayload: unknown;
    const uploadedFiles: File[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const payloadStr = formData.get("payload");
      if (typeof payloadStr !== "string") {
        return NextResponse.json({ error: "Missing order payload" }, { status: 400 });
      }
      rawPayload = JSON.parse(payloadStr);

      const photos = formData.getAll("photos");
      for (const item of photos) {
        if (item instanceof File && item.size > 0) {
          uploadedFiles.push(item);
        }
      }
    } else {
      rawPayload = await request.json();
    }

    if (uploadedFiles.length > 6) {
      return NextResponse.json(
        { error: "You may upload a maximum of 6 photos." },
        { status: 400 }
      );
    }

    const parsed = OrderPayloadSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const product = await prisma.product.findFirst({
      where: { id: data.productId, visible: true },
    });

    if (!product) {
      return NextResponse.json({ error: "Selected package is unavailable." }, { status: 400 });
    }

    let productName = product.slug;
    try {
      const tr = JSON.parse(product.translationsJson) as Record<
        string,
        { name?: string }
      >;
      productName = tr[data.languageCode]?.name || tr.en?.name || product.slug;
    } catch {
      // Fallback to slug
    }

    // PRIVACY GUARANTEE: Validate customer photos strictly IN MEMORY — NEVER saved on server disk!
    const photoMetadata: Array<{
      originalName: string;
      sizeBytes: number;
      notStoredOnServer: true;
    }> = [];
    const emailAttachments: EmailAttachment[] = [];

    for (const file of uploadedFiles) {
      try {
        const validated = await validateImageInMemory(file);
        photoMetadata.push({
          originalName: validated.originalName,
          sizeBytes: validated.sizeBytes,
          notStoredOnServer: true,
        });
        emailAttachments.push({
          filename: validated.originalName,
          content: validated.buffer,
          contentType: validated.mimeType,
        });
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : "Invalid photo upload" },
          { status: 400 }
        );
      }
    }

    const orderNumber = generateOrderNumber();
    const order = await prisma.order.create({
      data: {
        orderNumber,
        productId: product.id,
        productNameSnapshot: productName,
        priceSnapshot: product.price,
        currencySnapshot: product.currency,
        languageCode: data.languageCode,
        childrenJson: JSON.stringify(data.children),
        specialMessage: data.specialMessage,
        photosJson: JSON.stringify(photoMetadata),
        parentName: data.parentName,
        parentEmail: data.parentEmail,
        status: "new",
        paymentStatus: "unpaid",
      },
    });

    const settings = await getSiteSettings();
    let checkoutUrl = settings.checkoutUrl?.trim() || "";
    let stripeMode = false;

    // If Stripe Gateway is enabled in Admin, create a real Stripe Checkout Session
    const stripeConfig = await getConfiguredStripeClient();
    if (stripeConfig) {
      try {
        const baseUrl = getBaseUrl();
        const orderPath = buildLocalePath(data.languageCode, "/order");
        const session = await stripeConfig.stripe.checkout.sessions.create({
          mode: "payment",
          customer_email: data.parentEmail,
          client_reference_id: order.orderNumber,
          line_items: [
            {
              price_data: {
                currency: (product.currency || "USD").toLowerCase(),
                unit_amount: toStripeAmount(product.price, product.currency),
                product_data: {
                  name: productName,
                  description: `Personalized greeting for ${data.children
                    .map((c) => c.name)
                    .join(", ")}`,
                },
              },
              quantity: 1,
            },
          ],
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
          },
          success_url: `${baseUrl}${orderPath}?paid=1&order=${encodeURIComponent(
            order.orderNumber
          )}&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${baseUrl}${orderPath}?cancelled=1&order=${encodeURIComponent(
            order.orderNumber
          )}`,
        });

        if (session.url) {
          checkoutUrl = session.url;
          stripeMode = true;
          await prisma.order.update({
            where: { id: order.id },
            data: {
              paymentStatus: "pending",
              stripeSessionId: session.id,
            },
          });
        }
      } catch (stripeErr) {
        console.error("Stripe Checkout session creation failed:", stripeErr);
        return NextResponse.json(
          {
            error:
              "Payment gateway error while creating checkout session. Please contact support or try again.",
          },
          { status: 502 }
        );
      }
    }

    // Send transactional emails (non-blocking failure) — photos forwarded directly via email and discarded from RAM
    const childrenSummary = data.children
      .map((c) => `${c.name}${c.age ? ` (age ${c.age})` : ""}${c.note ? ` — ${c.note}` : ""}`)
      .join("\n");

    const adminInbox = (settings.mailAdminEmail || settings.contactEmail || "").trim();
    if (adminInbox) {
      await sendSiteEmail({
        to: adminInbox,
        replyTo: data.parentEmail,
        subject: `[${settings.siteName}] New Order ${order.orderNumber} — ${productName}`,
        text: `New Santaroo order received!\n\nOrder #: ${order.orderNumber}\nPackage: ${productName} (${product.currency} ${product.price})\nParent: ${data.parentName} <${data.parentEmail}>\nChildren:\n${childrenSummary}\n\nSpecial Instructions:\n${data.specialMessage || "(none)"}\n\nPhotos attached: ${emailAttachments.length} (not saved on server per privacy guarantee).`,
        attachments: emailAttachments,
      }).catch((err) => console.error("Admin order email failed:", err));
    }

    await sendSiteEmail({
      to: data.parentEmail,
      subject: `We received your ${settings.siteName} order (${order.orderNumber})`,
      text: `Hi ${data.parentName},\n\nThank you for ordering from ${settings.siteName}!\n\nOrder Reference: ${order.orderNumber}\nPackage: ${productName} (${product.currency} ${product.price})\nChildren: ${data.children.map((c) => c.name).join(", ")}\n\nPrivacy Promise: Any photos you shared are never saved on our servers and are never disclosed publicly — not even in testimonials.\n\nWarm holiday wishes,\n${settings.siteName} Team`,
    }).catch((err) => console.error("Customer order email failed:", err));

    // Explicitly release in-memory buffers
    emailAttachments.length = 0;

    return NextResponse.json(
      {
        id: order.id,
        orderNumber: order.orderNumber,
        checkoutUrl,
        stripeMode,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Order creation error:", err);
    return NextResponse.json(
      { error: "Unable to save your order. Please try again." },
      { status: 500 }
    );
  }
}
