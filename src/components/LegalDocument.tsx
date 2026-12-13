import type { LegalPageContent } from "@/lib/default-content";

export function LegalDocument({ doc }: { doc: LegalPageContent }) {
  const isTemplate = doc.body.includes("[TEMPLATE");
  const paragraphs = doc.body.split(/\n{2,}/).filter((p) => p.trim().length > 0);

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <header className="border-b border-border pb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {doc.title}
        </h1>
        {doc.lastUpdated && (
          <p className="mt-2 text-xs text-ink-muted">Last updated: {doc.lastUpdated}</p>
        )}
        {isTemplate && (
          <div className="mt-4 rounded-control border border-gold/50 bg-gold-soft px-4 py-3 text-xs font-medium text-ink">
            Notice: This page contains placeholder template text marked{" "}
            <strong>[TEMPLATE — review with a lawyer]</strong>. Customize it in the Admin Panel
            and have a qualified attorney review it before accepting live orders.
          </div>
        )}
      </header>

      <div className="mt-8 space-y-5 text-sm leading-relaxed text-ink-muted sm:text-base">
        {paragraphs.map((p, idx) => (
          <p key={idx} className="whitespace-pre-line">
            {p}
          </p>
        ))}
      </div>
    </article>
  );
}
