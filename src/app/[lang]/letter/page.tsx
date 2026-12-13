import type { Metadata } from "next";
import { LetterForm } from "@/components/LetterForm";
import { buildPageMetadata, getLocalizedBundle } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  return buildPageMetadata(lang, "letter", "/letter");
}

export default async function LetterPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const bundle = await getLocalizedBundle(lang);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {bundle.ui.letterTitle}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
          {bundle.ui.letterSubtitle}
        </p>
      </div>

      <LetterForm langCode={lang} ui={bundle.ui} />
    </div>
  );
}
