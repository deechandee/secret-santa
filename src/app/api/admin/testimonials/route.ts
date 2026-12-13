import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { prisma } from "@/lib/prisma";

const TestimonialSchema = z.object({
  id: z.string().optional(),
  authorName: z.string().trim().min(1, "Author name is required").max(80),
  authorLocation: z.string().trim().max(80).optional().default(""),
  rating: z.number().int().min(1).max(5).default(5),
  visible: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  translations: z.record(z.string(), z.object({ quote: z.string() })),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const testimonials = await prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ testimonials });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = TestimonialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid testimonial" },
      { status: 400 }
    );
  }

  await createContentBackup(`Before adding testimonial from "${parsed.data.authorName}"`);
  const count = await prisma.testimonial.count();
  const testimonial = await prisma.testimonial.create({
    data: {
      authorName: parsed.data.authorName,
      authorLocation: parsed.data.authorLocation,
      rating: parsed.data.rating,
      visible: parsed.data.visible,
      sortOrder: count,
      translationsJson: JSON.stringify(parsed.data.translations),
    },
  });

  return NextResponse.json({ testimonial }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = TestimonialSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: "Invalid testimonial update" }, { status: 400 });
  }

  await createContentBackup(`Before editing testimonial from "${parsed.data.authorName}"`);
  const testimonial = await prisma.testimonial.update({
    where: { id: parsed.data.id },
    data: {
      authorName: parsed.data.authorName,
      authorLocation: parsed.data.authorLocation,
      rating: parsed.data.rating,
      visible: parsed.data.visible,
      sortOrder: parsed.data.sortOrder,
      translationsJson: JSON.stringify(parsed.data.translations),
    },
  });

  return NextResponse.json({ testimonial });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await createContentBackup("Before deleting testimonial");
  await prisma.testimonial.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
