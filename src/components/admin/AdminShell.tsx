"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  HelpCircle,
  History,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Star,
  X,
  AlertCircle,
} from "lucide-react";
import { BackupsTab } from "./BackupsTab";
import { ContentTab } from "./ContentTab";
import { DashboardTab } from "./DashboardTab";
import { FaqsTab } from "./FaqsTab";
import { InboxTab } from "./InboxTab";
import { MediaTab } from "./MediaTab";
import { OrdersTab } from "./OrdersTab";
import { PaymentsEmailTab } from "./PaymentsEmailTab";
import { ProductsTab } from "./ProductsTab";
import { SettingsTab } from "./SettingsTab";
import { SocialProofTab } from "./SocialProofTab";

export type AdminTabId =
  | "dashboard"
  | "orders"
  | "content"
  | "products"
  | "faqs"
  | "social"
  | "media"
  | "payments"
  | "settings"
  | "backups"
  | "inbox";

export interface ToastMessage {
  id: number;
  type: "success" | "error";
  text: string;
}

export interface AdminContextProps {
  csrfToken: string;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  notify: (text: string, type?: "success" | "error") => void;
  goToTab: (tab: AdminTabId) => void;
}

interface AdminShellProps {
  siteName: string;
  logoUrl?: string;
  userEmail: string;
  csrfToken: string;
}

const NAV_ITEMS: Array<{ id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "content", label: "Content & SEO", icon: FileText },
  { id: "products", label: "Products & Pricing", icon: Package },
  { id: "faqs", label: "FAQ Accordion", icon: HelpCircle },
  { id: "social", label: "Reviews & Stats", icon: Star },
  { id: "media", label: "Media Library", icon: ImageIcon },
  { id: "payments", label: "Payments & Email", icon: CreditCard },
  { id: "settings", label: "Settings & Languages", icon: Settings },
  { id: "backups", label: "Backups & Restore", icon: History },
  { id: "inbox", label: "Messages & Letters", icon: Inbox },
];

export function AdminShell({ siteName, logoUrl, userEmail, csrfToken }: AdminShellProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTabId>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: "success" | "error" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (init.method && !["GET", "HEAD", "OPTIONS"].includes(init.method.toUpperCase())) {
        headers.set("x-csrf-token", csrfToken);
      }
      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        router.refresh();
      }
      return res;
    },
    [csrfToken, router]
  );

  const handleLogout = async () => {
    await adminFetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  };

  const ctx: AdminContextProps = {
    csrfToken,
    adminFetch,
    notify,
    goToTab: (t) => {
      setActiveTab(t);
      setSidebarOpen(false);
    },
  };

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <div className="flex items-center">
            <img
              src={logoUrl || "/brand/santaroo-logo.svg"}
              alt={siteName}
              className="h-8 w-auto max-w-[160px] object-contain"
            />
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-ink-muted hover:bg-surface-alt lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Admin sections" className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-control px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? "bg-accent text-accent-contrast shadow-soft"
                    : "text-ink-muted hover:bg-surface-alt hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <p className="truncate text-xs font-medium text-ink">{userEmail}</p>
          <div className="mt-3 flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="btn-secondary flex-1 px-3 py-2 text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface text-ink-muted hover:border-accent hover:text-accent"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface text-ink lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-xl font-semibold text-ink">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </h1>
          </div>
          <Link
            href="/"
            target="_blank"
            className="hidden items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-accent sm:inline-flex"
          >
            <span>Open public site</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === "dashboard" && <DashboardTab ctx={ctx} />}
          {activeTab === "orders" && <OrdersTab ctx={ctx} />}
          {activeTab === "content" && <ContentTab ctx={ctx} />}
          {activeTab === "products" && <ProductsTab ctx={ctx} />}
          {activeTab === "faqs" && <FaqsTab ctx={ctx} />}
          {activeTab === "social" && <SocialProofTab ctx={ctx} />}
          {activeTab === "media" && <MediaTab ctx={ctx} />}
          {activeTab === "payments" && <PaymentsEmailTab ctx={ctx} />}
          {activeTab === "settings" && <SettingsTab ctx={ctx} />}
          {activeTab === "backups" && <BackupsTab ctx={ctx} />}
          {activeTab === "inbox" && <InboxTab ctx={ctx} />}
        </main>
      </div>

      {/* Toast stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-control border px-4 py-3 text-xs font-medium shadow-card ${
              t.type === "error"
                ? "border-red-300 bg-red-50 text-red-900"
                : "border-border bg-surface text-ink"
            }`}
          >
            {t.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
