import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const [orders, recentOrders, unreadMessages, letterCount] = await Promise.all([
    prisma.order.findMany({
      select: { status: true, priceSnapshot: true, currencySnapshot: true },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.contactMessage.count({ where: { isRead: false } }),
    prisma.letterSubmission.count(),
  ]);

  const totalOrders = orders.length;
  const newOrders = orders.filter((o) => o.status === "new").length;
  const inProduction = orders.filter((o) => o.status === "in_production").length;
  const delivered = orders.filter((o) => o.status === "delivered").length;

  const revenueByCurrency: Record<string, number> = {};
  for (const o of orders) {
    if (o.status !== "refunded") {
      const curr = o.currencySnapshot || "USD";
      revenueByCurrency[curr] = (revenueByCurrency[curr] || 0) + o.priceSnapshot;
    }
  }

  return NextResponse.json({
    totalOrders,
    newOrders,
    inProduction,
    delivered,
    revenueByCurrency,
    unreadMessages,
    letterCount,
    recentOrders,
  });
}
