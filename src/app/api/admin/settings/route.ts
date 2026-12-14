import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { normalizeHex } from "@/lib/color";
import { prisma } from "@/lib/prisma";

const OptionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) =>
      v === "" ||
      /^https?:\/\//i.test(v) ||
      v.startsWith("/api/files/") ||
      v.startsWith("/brand/"),
    "Must be empty or a valid http(s) or local asset URL"
  );

const SettingsSchema = z.object({
  siteName: z.string().trim().min(1).max(80).optional(),
  logoUrl: OptionalUrl.optional(),
  accentColor: z.string().trim().optional(),
  checkoutUrl: OptionalUrl.optional(),
  analyticsId: z.string().trim().max(60).optional(),
  countdownDeadline: z.string().trim().max(60).optional(),
  announcementEnabled: z.boolean().optional(),
  sampleVideoUrl: OptionalUrl.optional(),
  contactEmail: z.string().trim().max(180).optional(),
  contactPhone: z.string().trim().max(60).optional(),
  contactAddress: z.string().trim().max(300).optional(),
  socialInstagram: OptionalUrl.optional(),
  socialFacebook: OptionalUrl.optional(),
  socialYoutube: OptionalUrl.optional(),
  socialTiktok: OptionalUrl.optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const settings = await prisma.siteSetting.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" },
    select: {
      id: true,
      siteName: true,
      logoUrl: true,
      accentColor: true,
      checkoutUrl: true,
      analyticsId: true,
      countdownDeadline: true,
      announcementEnabled: true,
      sampleVideoUrl: true,
      contactEmail: true,
      contactPhone: true,
      contactAddress: true,
      socialInstagram: true,
      socialFacebook: true,
      socialYoutube: true,
      socialTiktok: true,
      updatedAt: true,
    },
  });
  return NextResponse.json({ settings });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = SettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings" },
      { status: 400 }
    );
  }

  await createContentBackup("Before updating site settings");

  const data = { ...parsed.data };
  if (data.accentColor !== undefined) {
    data.accentColor = normalizeHex(data.accentColor);
  }

  const settings = await prisma.siteSetting.upsert({
    where: { id: "singleton" },
    update: data,
    create: { id: "singleton", ...data },
  });

  return NextResponse.json({ settings });
}
