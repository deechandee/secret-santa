import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function escapeCsvCell(value: string): string {
  const str = String(value ?? "");
  // Prevent CSV formula injection in spreadsheet apps
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status")?.trim() || "";
  const search = searchParams.get("search")?.trim() || "";
  const format = searchParams.get("format")?.trim() || "json";

  const where: Record<string, unknown> = {};
  if (status && status !== "all") {
    where.status = status;
  }
  if (search) {
    where.OR = [
      { orderNumber: { contains: search } },
      { parentName: { contains: search } },
      { parentEmail: { contains: search } },
      { productNameSnapshot: { contains: search } },
      { childrenJson: { contains: search } },
    ];
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  if (format === "csv") {
    const header = [
      "Order Number",
      "Date",
      "Status",
      "Package",
      "Price",
      "Currency",
      "Language",
      "Parent Name",
      "Parent Email",
      "Children",
      "Photos Count",
      "Special Message",
      "Internal Notes",
    ];

    const rows = orders.map((o) => {
      let childrenSummary = "";
      try {
        const list = JSON.parse(o.childrenJson) as Array<{ name: string; age?: string }>;
        childrenSummary = list
          .map((c) => (c.age ? `${c.name} (${c.age})` : c.name))
          .join("; ");
      } catch {
        childrenSummary = o.childrenJson;
      }

      let photoCount = 0;
      try {
        const photos = JSON.parse(o.photosJson) as unknown[];
        photoCount = photos.length;
      } catch {
        photoCount = 0;
      }

      return [
        o.orderNumber,
        o.createdAt.toISOString(),
        o.status,
        o.productNameSnapshot,
        String(o.priceSnapshot),
        o.currencySnapshot,
        o.languageCode,
        o.parentName,
        o.parentEmail,
        childrenSummary,
        String(photoCount),
        o.specialMessage,
        o.internalNotes,
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csv = [header.join(","), ...rows].join("\r\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="secret-santa-orders-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({ orders });
}
