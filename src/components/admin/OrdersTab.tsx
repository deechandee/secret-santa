"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Eye, Search, Save, Trash2, X } from "lucide-react";
import type { AdminContextProps } from "./AdminShell";

interface OrderRecord {
  id: string;
  orderNumber: string;
  productNameSnapshot: string;
  priceSnapshot: number;
  currencySnapshot: string;
  languageCode: string;
  childrenJson: string;
  specialMessage: string;
  photosJson: string;
  parentName: string;
  parentEmail: string;
  status: string;
  paymentStatus?: string;
  internalNotes: string;
  createdAt: string;
}

const STATUSES = ["all", "new", "in_production", "delivered", "refunded"] as const;

export function OrdersTab({ ctx }: { ctx: AdminContextProps }) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [editStatus, setEditStatus] = useState("new");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (search.trim()) qs.set("search", search.trim());
      const res = await ctx.adminFetch(`/api/admin/orders?${qs.toString()}`);
      const json = await res.json();
      setOrders(json.orders || []);
    } catch {
      ctx.notify("Failed to fetch orders", "error");
    } finally {
      setLoading(false);
    }
  }, [ctx, statusFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadOrders();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const openDetail = (order: OrderRecord) => {
    setSelected(order);
    setEditStatus(order.status);
    setEditNotes(order.internalNotes || "");
  };

  const handleSaveOrder = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await ctx.adminFetch(`/api/admin/orders/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: editStatus, internalNotes: editNotes }),
      });
      if (!res.ok) {
        const d = await res.json();
        ctx.notify(d.error || "Update failed", "error");
      } else {
        const d = await res.json();
        setSelected(d.order);
        setOrders((prev) => prev.map((o) => (o.id === d.order.id ? d.order : o)));
        ctx.notify("Order updated");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!window.confirm("Delete this order and its uploaded photos permanently?")) return;
    const res = await ctx.adminFetch(`/api/admin/orders/${id}`, { method: "DELETE" });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== id));
      setSelected(null);
      ctx.notify("Order deleted");
    } else {
      ctx.notify("Could not delete order", "error");
    }
  };

  const csvUrl = `/api/admin/orders?format=csv${
    statusFilter !== "all" ? `&status=${encodeURIComponent(statusFilter)}` : ""
  }${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ""}`;

  const parsedChildren = selected
    ? (() => {
        try {
          return JSON.parse(selected.childrenJson) as Array<{
            name: string;
            age?: string;
            note?: string;
          }>;
        } catch {
          return [];
        }
      })()
    : [];

  const parsedPhotos = selected
    ? (() => {
        try {
          return JSON.parse(selected.photosJson) as Array<{
            url?: string;
            originalName: string;
            notStoredOnServer?: boolean;
          }>;
        } catch {
          return [];
        }
      })()
    : [];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:min-w-[220px] sm:max-w-sm sm:flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, name, email..."
              aria-label="Search orders"
              className="input-field pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="input-field w-full sm:w-auto"
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === "all" ? "All statuses" : st.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        <a href={csvUrl} className="btn-secondary text-xs">
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export CSV</span>
        </a>
      </div>

      {/* Orders table */}
      <div className="card-minimal overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-ink-muted">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-muted">No matching orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-bg text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-bg/50">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-ink">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-ink">{order.parentName}</div>
                      <div className="text-xs text-ink-muted">{order.parentEmail}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-ink">{order.productNameSnapshot}</div>
                      <div className="text-xs text-ink-muted">
                        {order.currencySnapshot} {order.priceSnapshot} · {order.languageCode}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-block rounded-full bg-surface-alt px-2.5 py-1 text-xs font-semibold capitalize text-ink">
                          {order.status.replace("_", " ")}
                        </span>
                        {order.paymentStatus && order.paymentStatus !== "unpaid" && (
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              order.paymentStatus === "paid"
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {order.paymentStatus}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-ink-muted">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(order)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order detail drawer/modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selected.orderNumber}`}
          className="fixed inset-0 z-50 flex items-stretch justify-end bg-ink/45 p-0 sm:p-4"
        >
          <div className="flex h-[100dvh] w-full max-w-xl flex-col overflow-hidden bg-surface shadow-lifted sm:h-full sm:rounded-card">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  {selected.orderNumber}
                </h2>
                <p className="text-xs text-ink-muted">
                  {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close order details"
                className="inline-flex h-11 w-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface-alt"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div className="grid gap-3 rounded-control border border-border bg-bg p-4 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs text-ink-muted">Parent</span>
                  <p className="font-medium text-ink">{selected.parentName}</p>
                  <p className="text-xs text-ink-muted">{selected.parentEmail}</p>
                </div>
                <div>
                  <span className="text-xs text-ink-muted">Package</span>
                  <p className="font-medium text-ink">{selected.productNameSnapshot}</p>
                  <p className="text-xs text-ink-muted">
                    {selected.currencySnapshot} {selected.priceSnapshot} · Lang:{" "}
                    {selected.languageCode}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
                  Children ({parsedChildren.length})
                </h3>
                <ul className="mt-2 space-y-2">
                  {parsedChildren.map((c, i) => (
                    <li
                      key={i}
                      className="rounded-control border border-border bg-bg/60 px-4 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-ink">{c.name}</span>
                      {c.age && <span className="text-ink-muted"> · Age {c.age}</span>}
                      {c.note && <p className="mt-1 text-xs text-ink-muted">{c.note}</p>}
                    </li>
                  ))}
                </ul>
              </div>

              {selected.specialMessage && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
                    Special Instructions
                  </h3>
                  <p className="mt-2 whitespace-pre-line rounded-control border border-border bg-bg/60 p-3.5 text-sm text-ink">
                    {selected.specialMessage}
                  </p>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
                  Submitted Photos ({parsedPhotos.length})
                </h3>
                {parsedPhotos.length === 0 ? (
                  <p className="mt-2 text-xs text-ink-muted">No photos attached.</p>
                ) : parsedPhotos.every((p) => p.notStoredOnServer || !p.url) ? (
                  <div className="mt-2 rounded-control border border-[#257A05]/30 bg-[#EEF9F1]/70 p-3.5 text-xs text-ink">
                    <p className="font-semibold text-[#102C19]">
                      Zero-Storage Privacy Mode: {parsedPhotos.length} photo(s) forwarded directly
                      via email — not saved on server.
                    </p>
                    <ul className="mt-1.5 list-disc pl-4 text-ink-muted">
                      {parsedPhotos.map((p, idx) => (
                        <li key={idx}>{p.originalName}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-3 gap-3">
                    {parsedPhotos.map((p, idx) =>
                      p.url ? (
                        <a
                          key={idx}
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="overflow-hidden rounded-control border border-border bg-bg"
                        >
                          <img
                            src={p.url}
                            alt={p.originalName || `Photo ${idx + 1}`}
                            className="aspect-square w-full object-cover"
                          />
                        </a>
                      ) : null
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4 border-t border-border pt-5">
                <div>
                  <label
                    htmlFor="order-status-select"
                    className="block text-xs font-medium text-ink"
                  >
                    Order Status
                  </label>
                  <select
                    id="order-status-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="input-field mt-1.5"
                  >
                    <option value="new">New</option>
                    <option value="in_production">In Production</option>
                    <option value="delivered">Delivered</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="order-internal-notes"
                    className="block text-xs font-medium text-ink"
                  >
                    Internal Notes (not visible to customer)
                  </label>
                  <textarea
                    id="order-internal-notes"
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Production notes, payment confirmation ref, video link..."
                    className="input-field mt-1.5"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border px-6 py-4">
              <button
                type="button"
                onClick={() => handleDeleteOrder(selected.id)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:underline"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete order</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveOrder}
                className="btn-primary text-xs"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? "Saving..." : "Save changes"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
