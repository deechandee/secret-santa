import Link from "next/link";
import { Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-20 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Sparkles className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-6 font-display text-4xl font-semibold text-ink">Page not found</h1>
      <p className="mt-3 max-w-md text-sm text-ink-muted">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <Link href="/" className="btn-primary mt-8">
        Return to homepage
      </Link>
    </div>
  );
}
