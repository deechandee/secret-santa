import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { prisma } from "@/lib/prisma";

const ProductSchema = z.object({
  id: z.string().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  price: z.number().min(0).max(99999),
  currency: z.string().trim().min(3).max(5).default("USD"),
  visible: z.boolean().default(true),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
  translations: z.record(
    z.string(),
    z.object({
      name: z.string(),
      description: z.string(),
      badge: z.string().optional().default(""),
      features: z.array(z.string()).default([]),
    })
  ),
});

const ReorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const products = await prisma.product.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ products });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = ProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid product data" },
      { status: 400 }
    );
  }

  await createContentBackup(`Before adding product "${parsed.data.slug}"`);

  const count = await prisma.product.count();
  const created = await prisma.product.create({
    data: {
      slug: parsed.data.slug,
      price: parsed.data.price,
      currency: parsed.data.currency.toUpperCase(),
      visible: parsed.data.visible,
      featured: parsed.data.featured,
      sortOrder: parsed.data.sortOrder ?? count,
      translationsJson: JSON.stringify(parsed.data.translations),
    },
  });

  return NextResponse.json({ product: created }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();

  if ("orderedIds" in body) {
    const parsedOrder = ReorderSchema.safeParse(body);
    if (!parsedOrder.success) {
      return NextResponse.json({ error: "Invalid reorder payload" }, { status: 400 });
    }
    await createContentBackup("Before reordering products");
    await prisma.$transaction(
      parsedOrder.data.orderedIds.map((id, idx) =>
        prisma.product.update({ where: { id }, data: { sortOrder: idx } })
      )
    );
    return NextResponse.json({ ok: true });
  }

  const parsed = ProductSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json(
      { error: parsed.success ? "Product ID is required" : parsed.error.issues[0]?.message },
      { status: 400 }
    );
  }

  await createContentBackup(`Before editing product "${parsed.data.slug}"`);

  const updated = await prisma.product.update({
    where: { id: parsed.data.id },
    data: {
      slug: parsed.data.slug,
      price: parsed.data.price,
      currency: parsed.data.currency.toUpperCase(),
      visible: parsed.data.visible,
      featured: parsed.data.featured,
      sortOrder: parsed.data.sortOrder,
      translationsJson: JSON.stringify(parsed.data.translations),
    },
  });

  return NextResponse.json({ product: updated });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing product id" }, { status: 400 });
  }

  await createContentBackup("Before deleting product");
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
