import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { restoreContentBackup } from "@/lib/backup";
import { prisma } from "@/lib/prisma";

const RestoreSchema = z.object({
  backupId: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const backups = await prisma.contentBackup.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      summary: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ backups });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = RestoreSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid backup ID" }, { status: 400 });
    }

    const restored = await restoreContentBackup(parsed.data.backupId);
    return NextResponse.json({
      ok: true,
      restoredSummary: restored.summary,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Restore failed" },
      { status: 400 }
    );
  }
}
