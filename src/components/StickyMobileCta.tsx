"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { buildLocalePath } from "@/lib/locale-path";

interface StickyMobileCtaProps {
  langCode: string;
  label: string;
}

export function StickyMobileCta({ langCode, label }: StickyMobileCtaProps) {
  const pathname = usePathname();
  if (pathname?.endsWith("/order")) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-md md:hidden">
      <Link
        href={buildLocalePath(langCode, "/order")}
        className="btn-primary w-full py-3 text-sm shadow-card"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>{label}</span>
      </Link>
    </div>
  );
}
