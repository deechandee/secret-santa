import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { prisma } from "@/lib/prisma";

const RESERVED_CODES = new Set([
  "admin",
  "api",
  "order",
  "letter",
  "certificate",
  "contact",
  "privacy",
  "refund",
  "terms",
]);

const CreateLanguageSchema = z.object({
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z]{2}(?:-[a-z]{2})?$/, "Use a 2-letter ISO code (e.g. fr, de, es, ta)"),
  name: z.string().trim().min(1).max(60),
  nativeName: z.string().trim().min(1).max(60),
});

const ToggleLanguageSchema = z.object({
  code: z.string().trim().min(2),
  isEnabled: z.boolean(),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const languages = await prisma.language.findMany({
    orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }],
  });
  return NextResponse.json({ languages });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = CreateLanguageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid language" },
      { status: 400 }
    );
  }

  if (RESERVED_CODES.has(parsed.data.code)) {
    return NextResponse.json({ error: "Reserved language code" }, { status: 400 });
  }

  const existing = await prisma.language.findUnique({ where: { code: parsed.data.code } });
  if (existing) {
    return NextResponse.json({ error: "Language code already exists" }, { status: 409 });
  }

  await createContentBackup(`Before adding language "${parsed.data.name}"`);
  const count = await prisma.language.count();
  const language = await prisma.language.create({
    data: {
      code: parsed.data.code,
      name: parsed.data.name,
      nativeName: parsed.data.nativeName,
      isDefault: false,
      isEnabled: true,
      sortOrder: count,
    },
  });

  return NextResponse.json({ language }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = ToggleLanguageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const lang = await prisma.language.findUnique({ where: { code: parsed.data.code } });
  if (!lang) return NextResponse.json({ error: "Language not found" }, { status: 404 });
  if (lang.isDefault && !parsed.data.isEnabled) {
    return NextResponse.json(
      { error: "Cannot disable the default language." },
      { status: 400 }
    );
  }

  await createContentBackup(`Before toggling language "${lang.code}"`);
  const updated = await prisma.language.update({
    where: { code: parsed.data.code },
    data: { isEnabled: parsed.data.isEnabled },
  });

  return NextResponse.json({ language: updated });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) return NextResponse.json({ error: "Missing code" }, { status: 400 });

  const lang = await prisma.language.findUnique({ where: { code } });
  if (!lang) return NextResponse.json({ error: "Language not found" }, { status: 404 });
  if (lang.isDefault) {
    return NextResponse.json({ error: "Cannot delete the default language." }, { status: 400 });
  }

  await createContentBackup(`Before deleting language "${lang.code}"`);
  await prisma.language.delete({ where: { code } });
  return NextResponse.json({ ok: true });
}
