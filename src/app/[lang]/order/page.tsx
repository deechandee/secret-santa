import type { Metadata } from "next";
import { OrderWizard } from "@/components/OrderWizard";
import {
  buildPageMetadata,
  getLocalizedBundle,
  getPublicProducts,
} from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  return buildPageMetadata(lang, "order", "/order");
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ product?: string; paid?: string; cancelled?: string; order?: string }>;
}) {
  const [{ lang }, sp] = await Promise.all([params, searchParams]);
  const [bundle, products] = await Promise.all([
    getLocalizedBundle(lang),
    getPublicProducts(lang),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {bundle.ui.orderPageTitle}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
          {bundle.ui.orderPageSubtitle}
        </p>
      </div>

      <OrderWizard
        langCode={lang}
        products={products}
        initialProductId={sp.product}
        paidOrderNumber={sp.paid === "1" ? sp.order : undefined}
        cancelledOrderNumber={sp.cancelled === "1" ? sp.order : undefined}
        ui={bundle.ui}
      />
    </div>
  );
}
