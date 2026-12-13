"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Globe, Menu, Sparkles, X } from "lucide-react";
import type { AnnouncementContent, UiStrings } from "@/lib/default-content";
import { buildLocalePath } from "@/lib/locale-path";

interface LanguageItem {
  code: string;
  name: string;
  nativeName: string;
}

interface SiteHeaderProps {
  siteName: string;
  logoUrl: string;
  langCode: string;
  languages: LanguageItem[];
  ui: UiStrings;
  announcementEnabled: boolean;
  announcement: AnnouncementContent;
}

export function SiteHeader({
  siteName,
  logoUrl,
  langCode,
  languages,
  ui,
  announcementEnabled,
  announcement,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [extrasOpen, setExtrasOpen] = useState(false);

  const closeAll = useCallback(() => {
    setMobileOpen(false);
    setLangOpen(false);
    setExtrasOpen(false);
  }, []);

  useEffect(() => {
    closeAll();
  }, [pathname, closeAll]);

  // Close menus on outside click, hashchange, or Escape key
  useEffect(() => {
    if (!mobileOpen && !langOpen && !extrasOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        closeAll();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    const handleHashChange = () => closeAll();

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [mobileOpen, langOpen, extrasOpen, closeAll]);

  // Compute current subPath without language prefix so switching language keeps the same page
  const getSubPath = () => {
    const clean = pathname || "/";
    const prefix = `/${langCode}`;
    if (langCode !== "en" && (clean === prefix || clean.startsWith(`${prefix}/`))) {
      const rest = clean.slice(prefix.length);
      return rest === "" ? "/" : rest;
    }
    return clean;
  };

  const subPath = getSubPath();
  const currentLang = languages.find((l) => l.code === langCode) || {
    code: langCode,
    name: langCode.toUpperCase(),
    nativeName: langCode.toUpperCase(),
  };

  const homeUrl = buildLocalePath(langCode, "/");
  const orderUrl = buildLocalePath(langCode, "/order");
  const letterUrl = buildLocalePath(langCode, "/letter");
  const certUrl = buildLocalePath(langCode, "/certificate");
  const contactUrl = buildLocalePath(langCode, "/contact");

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-contrast"
      >
        Skip to content
      </a>

      {announcementEnabled && announcement.text?.trim() && (
        <div className="bg-accent text-accent-contrast">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-xs sm:text-sm">
            <span>{announcement.text}</span>
            {announcement.linkLabel?.trim() && (
              <Link
                href={buildLocalePath(langCode, announcement.linkHref || "/order")}
                onClick={closeAll}
                className="font-semibold underline decoration-current/60 underline-offset-4 hover:decoration-current"
              >
                {announcement.linkLabel} →
              </Link>
            )}
          </div>
        </div>
      )}

      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-border/80 bg-bg/95 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Logo */}
          <Link
            href={homeUrl}
            onClick={closeAll}
            className="flex items-center gap-2.5 text-ink transition-opacity hover:opacity-85"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={siteName}
                className="h-9 w-auto max-w-[160px] object-contain"
              />
            ) : (
              <>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-soft"
                  aria-hidden="true"
                >
                  <Sparkles className="h-4 w-4" />
                </span>
                <span className="whitespace-nowrap font-display text-xl font-semibold tracking-tight text-ink">
                  {siteName}
                </span>
              </>
            )}
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            <Link
              href={`${homeUrl}#how-it-works`}
              onClick={closeAll}
              className="whitespace-nowrap text-sm font-medium text-ink-muted transition-colors hover:text-ink"
            >
              {ui.navHowItWorks}
            </Link>
            <Link
              href={`${homeUrl}#packages`}
              onClick={closeAll}
              className="whitespace-nowrap text-sm font-medium text-ink-muted transition-colors hover:text-ink"
            >
              {ui.navPricing}
            </Link>
            <Link
              href={`${homeUrl}#sample`}
              onClick={closeAll}
              className="whitespace-nowrap text-sm font-medium text-ink-muted transition-colors hover:text-ink"
            >
              {ui.navSample}
            </Link>
            <Link
              href={`${homeUrl}#faq`}
              onClick={closeAll}
              className="whitespace-nowrap text-sm font-medium text-ink-muted transition-colors hover:text-ink"
            >
              {ui.navFaq}
            </Link>

            {/* Free Extras Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setExtrasOpen((v) => !v);
                  setLangOpen(false);
                }}
                aria-expanded={extrasOpen}
                className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                {ui.navExtras}
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {extrasOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-control border border-border bg-surface p-1.5 shadow-card">
                  <Link
                    href={letterUrl}
                    onClick={closeAll}
                    className="block rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-surface-alt"
                  >
                    {ui.navLetter}
                  </Link>
                  <Link
                    href={certUrl}
                    onClick={closeAll}
                    className="block rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-surface-alt"
                  >
                    {ui.navCertificate}
                  </Link>
                  <Link
                    href={contactUrl}
                    onClick={closeAll}
                    className="block rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-surface-alt"
                  >
                    {ui.navContact}
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language Switcher */}
            {languages.length > 1 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setLangOpen((v) => !v);
                    setExtrasOpen(false);
                    setMobileOpen(false);
                  }}
                  aria-expanded={langOpen}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-control border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-alt sm:px-3 sm:text-sm"
                >
                  <Globe className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <span className="sr-only">Language: </span>
                  <span>{currentLang.nativeName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                </button>
                {langOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-40 rounded-control border border-border bg-surface p-1.5 shadow-card"
                  >
                    {languages.map((lang) => {
                      const target = buildLocalePath(lang.code, subPath);
                      const isActive = lang.code === langCode;
                      return (
                        <Link
                          key={lang.code}
                          href={target}
                          role="menuitem"
                          onClick={closeAll}
                          className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                            isActive
                              ? "bg-accent-soft font-semibold text-accent"
                              : "text-ink hover:bg-surface-alt"
                          }`}
                        >
                          <span>{lang.nativeName}</span>
                          <span className="text-[11px] uppercase opacity-70">{lang.code}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <Link
              href={orderUrl}
              onClick={closeAll}
              className="btn-primary hidden whitespace-nowrap px-4 py-2 text-sm sm:inline-flex"
            >
              {ui.navOrderNow}
            </Link>

            <button
              type="button"
              onClick={() => {
                setMobileOpen((v) => !v);
                setLangOpen(false);
                setExtrasOpen(false);
              }}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-border bg-surface text-ink lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-surface px-4 py-4 shadow-card lg:hidden"
          >
            <div className="flex flex-col gap-1">
              <Link
                href={`${homeUrl}#how-it-works`}
                onClick={closeAll}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink active:bg-surface-alt hover:bg-surface-alt"
              >
                {ui.navHowItWorks}
              </Link>
              <Link
                href={`${homeUrl}#packages`}
                onClick={closeAll}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink active:bg-surface-alt hover:bg-surface-alt"
              >
                {ui.navPricing}
              </Link>
              <Link
                href={`${homeUrl}#sample`}
                onClick={closeAll}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink active:bg-surface-alt hover:bg-surface-alt"
              >
                {ui.navSample}
              </Link>
              <Link
                href={`${homeUrl}#faq`}
                onClick={closeAll}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink active:bg-surface-alt hover:bg-surface-alt"
              >
                {ui.navFaq}
              </Link>
              <div className="my-2 border-t border-border" />
              <Link
                href={letterUrl}
                onClick={closeAll}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink active:bg-surface-alt hover:bg-surface-alt"
              >
                {ui.navLetter}
              </Link>
              <Link
                href={certUrl}
                onClick={closeAll}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink active:bg-surface-alt hover:bg-surface-alt"
              >
                {ui.navCertificate}
              </Link>
              <Link
                href={contactUrl}
                onClick={closeAll}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink active:bg-surface-alt hover:bg-surface-alt"
              >
                {ui.navContact}
              </Link>
              <Link
                href={orderUrl}
                onClick={closeAll}
                className="btn-primary mt-3 w-full"
              >
                {ui.navOrderNow}
              </Link>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
