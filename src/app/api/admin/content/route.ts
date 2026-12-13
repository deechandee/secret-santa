import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { DEFAULT_EN_CONTENT } from "@/lib/default-content";
import { prisma } from "@/lib/prisma";

const VALID_SECTIONS = new Set(Object.keys(DEFAULT_EN_CONTENT));

const SaveSectionSchema = z.object({
  langCode: z.string().trim().min(2).max(10),
  sectionKey: z.string().trim().min(1),
  data: z.unknown(),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const [languages, translations, settings, products, faqs, testimonials, stats] =
    await Promise.all([
      prisma.language.findMany({ orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }] }),
      prisma.contentTranslation.findMany(),
      prisma.siteSetting.findUnique({ where: { id: "singleton" } }),
      prisma.product.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.statItem.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);

  const translationsByLang: Record<string, Record<string, unknown>> = {};
  for (const row of translations) {
    if (!translationsByLang[row.langCode]) {
      translationsByLang[row.langCode] = {};
    }
    try {
      translationsByLang[row.langCode][row.sectionKey] = JSON.parse(row.dataJson);
    } catch {
      translationsByLang[row.langCode][row.sectionKey] = {};
    }
  }

  return NextResponse.json({
    languages,
    translationsByLang,
    defaultEn: DEFAULT_EN_CONTENT,
    settings,
    products,
    faqs,
    testimonials,
    stats,
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = SaveSectionSchema.safeParse(body);
  if (!parsed.success || !VALID_SECTIONS.has(parsed.data.sectionKey)) {
    return NextResponse.json(
      { error: "Invalid content section payload" },
      { status: 400 }
    );
  }

  const { langCode, sectionKey, data } = parsed.data;
  const lang = await prisma.language.findUnique({ where: { code: langCode } });
  if (!lang) {
    return NextResponse.json({ error: "Language not found" }, { status: 404 });
  }

  // Backup previous state before applying change so restore brings back prior version
  await createContentBackup(`Before editing ${sectionKey} (${langCode})`);

  await prisma.contentTranslation.upsert({
    where: { langCode_sectionKey: { langCode, sectionKey } },
    update: { dataJson: JSON.stringify(data) },
    create: {
      langCode,
      sectionKey,
      dataJson: JSON.stringify(data),
    },
  });

  return NextResponse.json({ ok: true });
}
