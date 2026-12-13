import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createContentBackup } from "@/lib/backup";
import { prisma } from "@/lib/prisma";
import { deleteUploadedImage, saveUploadedImage } from "@/lib/uploads";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const files = await prisma.mediaFile.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ files });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const category = formData.get("category") === "logo" ? "logo" : "media";
    const setAsLogo = formData.get("setAsLogo") === "true";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    const saved = await saveUploadedImage(file, "media");
    const mediaRecord = await prisma.mediaFile.create({
      data: {
        filename: saved.filename,
        originalName: saved.originalName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        url: saved.url,
        category,
      },
    });

    if (setAsLogo) {
      await createContentBackup("Before uploading site logo");
      await prisma.siteSetting.upsert({
        where: { id: "singleton" },
        update: { logoUrl: saved.url },
        create: { id: "singleton", logoUrl: saved.url },
      });
    }

    return NextResponse.json({ file: mediaRecord }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing media id" }, { status: 400 });

  const media = await prisma.mediaFile.findUnique({ where: { id } });
  if (!media) return NextResponse.json({ error: "File not found" }, { status: 404 });

  await deleteUploadedImage("media", media.filename);
  await prisma.mediaFile.delete({ where: { id } });

  // Clear logoUrl if deleted file was the active logo
  const settings = await prisma.siteSetting.findUnique({ where: { id: "singleton" } });
  if (settings && settings.logoUrl === media.url) {
    await prisma.siteSetting.update({
      where: { id: "singleton" },
      data: { logoUrl: "" },
    });
  }

  return NextResponse.json({ ok: true });
}
