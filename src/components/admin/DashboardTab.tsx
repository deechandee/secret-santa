"use client";

import { useEffect, useState } from "react";
import { ArrowRight, DollarSign, Inbox, Mail, ShoppingBag, Sparkles } from "lucide-react";
import type { AdminContextProps } from "./AdminShell";

interface DashboardData {
  totalOrders: number;
  newOrders: number;
  inProduction: number;
  delivered: number;
  revenueByCurrency: Record<string, number>;
  unreadMessages: number;
  letterCount: number;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    parentName: string;
    parentEmail: string;
    productNameSnapshot: string;
    priceSnapshot: number;
    currencySnapshot: string;
    status: string;
    createdAt: string;
  }>;
}

const STATUS_BADGE: Record<string, string> = {
  new: "bg-accent-soft text-accent",
  in_production: "bg-gold-soft text-gold",
  delivered: "bg-emerald-50 text-emerald-800",
  refunded: "bg-stone-100 text-stone-600",
};

export function DashboardTab({ ctx }: { ctx: AdminContextProps }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    ctx
      .adminFetch("/api/admin/dashboard")
      .then((r) => r.json())
      .then((json) => {
        if (active) setData(json);
      })
      .catch(() => ctx.notify("Failed to load dashboard", "error"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ctx]);

  if (loading || !data) {
    return <p className="text-sm text-ink-muted">Loading overview...</p>;
  }

  const revenueText =
    Object.keys(data.revenueByCurrency).length === 0
      ? "$0"
      : Object.entries(data.revenueByCurrency)
          .map(([curr, amt]) => `${curr} ${amt.toFixed(amt % 1 === 0 ? 0 : 2)}`)
          .join(" · ");

  return (
    <div className="space-y-8">
      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-minimal p-5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">Total Orders</span>
            <ShoppingBag className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 font-display text-3xl font-semibold text-ink">
            {data.totalOrders}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {data.inProduction} in production · {data.delivered} delivered
          </p>
        </div>

        <div className="card-minimal p-5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">New Orders</span>
            <Sparkles className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 font-display text-3xl font-semibold text-accent">
            {data.newOrders}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Awaiting review & production</p>
        </div>

        <div className="card-minimal p-5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Revenue Estimate
            </span>
            <DollarSign className="h-4 w-4 text-gold" />
          </div>
          <p className="mt-3 font-display text-3xl font-semibold text-ink">{revenueText}</p>
          <p className="mt-1 text-xs text-ink-muted">Excluding refunded orders</p>
        </div>

        <div className="card-minimal p-5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">Inbox Activity</span>
            <Inbox className="h-4 w-4 text-gold" />
          </div>
          <p className="mt-3 font-display text-3xl font-semibold text-ink">
            {data.unreadMessages}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
            <Mail className="h-3 w-3" />
            <span>Unread messages · {data.letterCount} Santa letters</span>
          </p>
        </div>
      </div>

      {/* Recent orders */}
      <div className="card-minimal overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-ink">Recent Orders</h2>
          <button
            type="button"
            onClick={() => ctx.goToTab("orders")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
          >
            <span>Manage all orders</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {data.recentOrders.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-ink-muted">
            No orders placed yet. Orders submitted on the public site will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-bg text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-6 py-3">Order</th>
                  <th className="px-6 py-3">Parent</th>
                  <th className="px-6 py-3">Package</th>
                  <th className="px-6 py-3">Price</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-bg/50">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-ink">
                      {order.orderNumber}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-ink">{order.parentName}</div>
                      <div className="text-xs text-ink-muted">{order.parentEmail}</div>
                    </td>
                    <td className="px-6 py-3.5 text-ink">{order.productNameSnapshot}</td>
                    <td className="px-6 py-3.5 font-medium text-ink">
                      {order.currencySnapshot} {order.priceSnapshot}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                          STATUS_BADGE[order.status] || "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {order.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-ink-muted">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
