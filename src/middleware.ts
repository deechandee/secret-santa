import { NextRequest, NextResponse } from "next/server";

const KNOWN_UNPREFIXED_PAGES = new Set([
  "",
  "order",
  "letter",
  "certificate",
  "contact",
  "privacy",
  "refund",
  "terms",
]);

const LOCALE_SEGMENT_RE = /^[a-z]{2}(?:-[a-z]{2})?$/;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip internal Next routes, APIs, admin, static metadata routes, and files with extensions
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname === "/favicon.ico" ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0] ?? "";

  // Canonicalize /en or /en/... to clean unprefixed URLs
  if (first === "en") {
    const targetPath = "/" + segments.slice(1).join("/");
    const url = request.nextUrl.clone();
    url.pathname = targetPath === "/" ? "/" : targetPath;
    return NextResponse.redirect(url);
  }

  // If root or a known public route without a locale prefix, rewrite internally to /en/...
  if (KNOWN_UNPREFIXED_PAGES.has(first)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
    return NextResponse.rewrite(url);
  }

  // If the first segment looks like a language code (e.g. /si, /fr/order), pass through to /[lang]
  if (LOCALE_SEGMENT_RE.test(first)) {
    return NextResponse.next();
  }

  // Otherwise let Next.js handle (404)
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
