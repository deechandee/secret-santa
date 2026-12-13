import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { prisma } from "@/lib/prisma";

const FaqSchema = z.object({
  id: z.string().optional(),
  visible: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  translations: z.record(
    z.string(),
    z.object({
      question: z.string(),
      answer: z.string(),
    })
  ),
});

const ReorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const faqs = await prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ faqs });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = FaqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid FAQ data" }, { status: 400 });
  }

  await createContentBackup("Before adding FAQ item");
  const count = await prisma.faqItem.count();
  const faq = await prisma.faqItem.create({
    data: {
      visible: parsed.data.visible,
      sortOrder: count,
      translationsJson: JSON.stringify(parsed.data.translations),
    },
  });

  return NextResponse.json({ faq }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();

  if ("orderedIds" in body) {
    const parsedOrder = ReorderSchema.safeParse(body);
    if (!parsedOrder.success) {
      return NextResponse.json({ error: "Invalid FAQ reorder payload" }, { status: 400 });
    }
    await createContentBackup("Before reordering FAQs");
    await prisma.$transaction(
      parsedOrder.data.orderedIds.map((id, idx) =>
        prisma.faqItem.update({ where: { id }, data: { sortOrder: idx } })
      )
    );
    return NextResponse.json({ ok: true });
  }

  const parsed = FaqSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: "Invalid FAQ update" }, { status: 400 });
  }

  await createContentBackup("Before editing FAQ item");
  const faq = await prisma.faqItem.update({
    where: { id: parsed.data.id },
    data: {
      visible: parsed.data.visible,
      sortOrder: parsed.data.sortOrder,
      translationsJson: JSON.stringify(parsed.data.translations),
    },
  });

  return NextResponse.json({ faq });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing FAQ id" }, { status: 400 });
  }

  await createContentBackup("Before deleting FAQ item");
  await prisma.faqItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
