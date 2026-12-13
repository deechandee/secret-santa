import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { prisma } from "@/lib/prisma";

const StatSchema = z.object({
  id: z.string().optional(),
  value: z.string().trim().min(1, "Value is required").max(40),
  visible: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  translations: z.record(z.string(), z.object({ label: z.string() })),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const stats = await prisma.statItem.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ stats });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = StatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid statistic" },
      { status: 400 }
    );
  }

  await createContentBackup(`Before adding statistic "${parsed.data.value}"`);
  const count = await prisma.statItem.count();
  const stat = await prisma.statItem.create({
    data: {
      value: parsed.data.value,
      visible: parsed.data.visible,
      sortOrder: count,
      translationsJson: JSON.stringify(parsed.data.translations),
    },
  });

  return NextResponse.json({ stat }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = StatSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: "Invalid statistic update" }, { status: 400 });
  }

  await createContentBackup(`Before editing statistic "${parsed.data.value}"`);
  const stat = await prisma.statItem.update({
    where: { id: parsed.data.id },
    data: {
      value: parsed.data.value,
      visible: parsed.data.visible,
      sortOrder: parsed.data.sortOrder,
      translationsJson: JSON.stringify(parsed.data.translations),
    },
  });

  return NextResponse.json({ stat });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await createContentBackup("Before deleting statistic");
  await prisma.statItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
