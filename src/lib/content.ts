import type { Metadata } from "next";
import { prisma } from "./prisma";
import {
  DEFAULT_EN_CONTENT,
  type FaqTranslation,
  type LocalizedContentBundle,
  type ProductTranslation,
  type StatTranslation,
  type TestimonialTranslation,
} from "./default-content";

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

/**
 * Deeply merges overrides onto base. Empty strings in override do NOT clobber non-empty
 * English fallbacks, guaranteeing missing translations gracefully fall back to English.
 */
function deepMergeWithFallback<T>(base: T, override: unknown): T {
  if (override === undefined || override === null) return base;
  if (typeof base === "string") {
    if (typeof override === "string" && override.trim().length > 0) {
      return override as T;
    }
    return base;
  }
  if (Array.isArray(base)) {
    if (Array.isArray(override) && override.length > 0) {
      return override as T;
    }
    return base;
  }
  if (isPlainObject(base) && isPlainObject(override)) {
    const out: Record<string, unknown> = { ...base };
    for (const key of Object.keys(override)) {
      if (key in base) {
        out[key] = deepMergeWithFallback(base[key], override[key]);
      } else {
        out[key] = override[key];
      }
    }
    return out as T;
  }
  return override as T;
}

export async function getSiteSettings() {
  let settings = await prisma.siteSetting.findUnique({ where: { id: "singleton" } });
  if (!settings) {
    settings = await prisma.siteSetting.create({ data: { id: "singleton" } });
  }
  return settings;
}

export async function getEnabledLanguages() {
  const langs = await prisma.language.findMany({
    where: { isEnabled: true },
    orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }],
  });
  return langs;
}

export async function getAllLanguages() {
  return prisma.language.findMany({
    orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }],
  });
}

export async function resolveValidLanguage(langCode: string) {
  const enabled = await getEnabledLanguages();
  const match = enabled.find((l) => l.code === langCode);
  return { match, enabled };
}

export async function getLocalizedBundle(langCode: string): Promise<LocalizedContentBundle> {
  const rows = await prisma.contentTranslation.findMany({
    where: {
      langCode: { in: langCode === "en" ? ["en"] : ["en", langCode] },
    },
  });

  const enMap = new Map<string, unknown>();
  const targetMap = new Map<string, unknown>();

  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.dataJson);
      if (row.langCode === "en") {
        enMap.set(row.sectionKey, parsed);
      } else {
        targetMap.set(row.sectionKey, parsed);
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  const keys = Object.keys(DEFAULT_EN_CONTENT) as (keyof LocalizedContentBundle)[];
  const result = {} as Record<string, unknown>;

  for (const key of keys) {
    const withEn = deepMergeWithFallback(DEFAULT_EN_CONTENT[key], enMap.get(key));
    result[key] =
      langCode === "en"
        ? withEn
        : deepMergeWithFallback(withEn, targetMap.get(key));
  }

  return result as unknown as LocalizedContentBundle;
}

export interface PublicProduct {
  id: string;
  slug: string;
  price: number;
  currency: string;
  visible: boolean;
  featured: boolean;
  sortOrder: number;
  name: string;
  description: string;
  badge?: string;
  features: string[];
}

function pickTranslation<T extends object>(
  translationsJson: string,
  langCode: string,
  fallback: T
): T {
  try {
    const map = JSON.parse(translationsJson) as Record<string, Partial<T>>;
    const enVal = map.en ? deepMergeWithFallback(fallback, map.en) : fallback;
    if (langCode === "en" || !map[langCode]) return enVal;
    return deepMergeWithFallback(enVal, map[langCode]);
  } catch {
    return fallback;
  }
}

export async function getPublicProducts(langCode: string): Promise<PublicProduct[]> {
  const rows = await prisma.product.findMany({
    where: { visible: true },
    orderBy: { sortOrder: "asc" },
  });

  return rows.map((p) => {
    const tr = pickTranslation<ProductTranslation>(p.translationsJson, langCode, {
      name: p.slug,
      description: "",
      features: [],
    });
    return {
      id: p.id,
      slug: p.slug,
      price: p.price,
      currency: p.currency,
      visible: p.visible,
      featured: p.featured,
      sortOrder: p.sortOrder,
      name: tr.name,
      description: tr.description,
      badge: tr.badge,
      features: Array.isArray(tr.features) ? tr.features : [],
    };
  });
}

export interface PublicFaq {
  id: string;
  sortOrder: number;
  question: string;
  answer: string;
}

export async function getPublicFaqs(langCode: string): Promise<PublicFaq[]> {
  const rows = await prisma.faqItem.findMany({
    where: { visible: true },
    orderBy: { sortOrder: "asc" },
  });

  return rows.map((f) => {
    const tr = pickTranslation<FaqTranslation>(f.translationsJson, langCode, {
      question: "",
      answer: "",
    });
    return {
      id: f.id,
      sortOrder: f.sortOrder,
      question: tr.question,
      answer: tr.answer,
    };
  });
}

export interface PublicTestimonial {
  id: string;
  authorName: string;
  authorLocation: string;
  rating: number;
  quote: string;
}

export async function getPublicTestimonials(langCode: string): Promise<PublicTestimonial[]> {
  const rows = await prisma.testimonial.findMany({
    where: { visible: true },
    orderBy: { sortOrder: "asc" },
  });

  return rows
    .map((t) => {
      const tr = pickTranslation<TestimonialTranslation>(t.translationsJson, langCode, {
        quote: "",
      });
      return {
        id: t.id,
        authorName: t.authorName,
        authorLocation: t.authorLocation,
        rating: t.rating,
        quote: tr.quote,
      };
    })
    .filter((t) => t.quote.trim().length > 0);
}

export interface PublicStat {
  id: string;
  value: string;
  label: string;
}

export async function getPublicStats(langCode: string): Promise<PublicStat[]> {
  const rows = await prisma.statItem.findMany({
    where: { visible: true },
    orderBy: { sortOrder: "asc" },
  });

  return rows
    .map((s) => {
      const tr = pickTranslation<StatTranslation>(s.translationsJson, langCode, {
        label: "",
      });
      return {
        id: s.id,
        value: s.value,
        label: tr.label,
      };
    })
    .filter((s) => s.value.trim().length > 0 && s.label.trim().length > 0);
}

export function buildLocalePath(langCode: string, subPath: string): string {
  const normalized = subPath.startsWith("/") ? subPath : `/${subPath}`;
  if (langCode === "en") {
    return normalized === "" ? "/" : normalized;
  }
  if (normalized === "/") {
    return `/${langCode}`;
  }
  return `/${langCode}${normalized}`;
}

export function getBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export async function buildPageMetadata(
  langCode: string,
  seoKey: keyof LocalizedContentBundle["seo"],
  subPath: string
): Promise<Metadata> {
  const [bundle, settings, languages] = await Promise.all([
    getLocalizedBundle(langCode),
    getSiteSettings(),
    getEnabledLanguages(),
  ]);

  const entry = bundle.seo[seoKey] || bundle.seo.home;
  const baseUrl = getBaseUrl();
  const canonicalPath = buildLocalePath(langCode, subPath);

  const languageAlternates: Record<string, string> = {};
  for (const lang of languages) {
    languageAlternates[lang.code] = `${baseUrl}${buildLocalePath(lang.code, subPath)}`;
  }
  languageAlternates["x-default"] = `${baseUrl}${buildLocalePath("en", subPath)}`;

  return {
    title: entry.title,
    description: entry.description,
    alternates: {
      canonical: `${baseUrl}${canonicalPath}`,
      languages: languageAlternates,
    },
    openGraph: {
      title: entry.title,
      description: entry.description,
      siteName: settings.siteName,
      url: `${baseUrl}${canonicalPath}`,
      type: "website",
      locale: langCode,
    },
    twitter: {
      card: "summary_large_image",
      title: entry.title,
      description: entry.description,
    },
  };
}

export function formatCurrency(price: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: price % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    return `${currency} ${price.toFixed(price % 1 === 0 ? 0 : 2)}`;
  }
}
