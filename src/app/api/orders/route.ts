import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/content";
import { saveUploadedImage } from "@/lib/uploads";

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
  return `SS-${year}-${suffix}`;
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

    // Validate and persist uploaded photos
    const savedPhotos: Array<{ url: string; originalName: string; filename: string }> = [];
    for (const file of uploadedFiles) {
      try {
        const saved = await saveUploadedImage(file, "orders");
        savedPhotos.push({
          url: saved.url,
          originalName: saved.originalName,
          filename: saved.filename,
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
        photosJson: JSON.stringify(savedPhotos),
        parentName: data.parentName,
        parentEmail: data.parentEmail,
        status: "new",
      },
    });

    const settings = await getSiteSettings();
    const checkoutUrl = settings.checkoutUrl?.trim() || "";

    return NextResponse.json(
      {
        id: order.id,
        orderNumber: order.orderNumber,
        checkoutUrl,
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
