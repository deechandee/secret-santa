"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import type { PublicProduct } from "@/lib/content";
import type { UiStrings } from "@/lib/default-content";

interface ChildInput {
  name: string;
  age: string;
  note: string;
}

interface SelectedPhoto {
  file: File;
  previewUrl: string;
}

interface OrderWizardProps {
  langCode: string;
  products: PublicProduct[];
  initialProductId?: string;
  paidOrderNumber?: string;
  cancelledOrderNumber?: string;
  ui: UiStrings;
}

const MAX_PHOTOS = 6;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function formatMoney(price: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: price % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    return `${currency} ${price}`;
  }
}

export function OrderWizard({
  langCode,
  products,
  initialProductId,
  paidOrderNumber,
  cancelledOrderNumber,
  ui,
}: OrderWizardProps) {
  const defaultProdId =
    products.find((p) => p.id === initialProductId)?.id ||
    products.find((p) => p.featured)?.id ||
    products[0]?.id ||
    "";

  const [step, setStep] = useState(0);
  const [productId, setProductId] = useState(defaultProdId);
  const [children, setChildren] = useState<ChildInput[]>([{ name: "", age: "", note: "" }]);
  const [specialMessage, setSpecialMessage] = useState("");
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [parentName, setParentName] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState<{
    orderNumber: string;
    checkoutUrl: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      for (const p of photos) {
        URL.revokeObjectURL(p.previewUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const steps = [
    ui.stepProduct,
    ui.stepChildren,
    ui.stepPhotos,
    ui.stepContact,
    ui.stepReview,
  ];

  const selectedProduct = products.find((p) => p.id === productId);

  const handleAddChild = () => {
    if (children.length >= 5) return;
    setChildren((prev) => [...prev, { name: "", age: "", note: "" }]);
  };

  const handleRemoveChild = (idx: number) => {
    if (children.length <= 1) return;
    setChildren((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateChild = (idx: number, field: keyof ChildInput, val: string) => {
    setChildren((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: val } : c))
    );
  };

  const handlePhotoFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    setError("");

    const incoming = Array.from(fileList);
    if (photos.length + incoming.length > MAX_PHOTOS) {
      setError(`You can upload up to ${MAX_PHOTOS} photos in total.`);
      return;
    }

    const next: SelectedPhoto[] = [];
    for (const f of incoming) {
      if (!ALLOWED_TYPES.has(f.type)) {
        setError(`"${f.name}" is not a supported image format (JPG, PNG, WebP, or GIF).`);
        return;
      }
      if (f.size > MAX_BYTES) {
        setError(`"${f.name}" exceeds the 5 MB limit.`);
        return;
      }
      next.push({ file: f, previewUrl: URL.createObjectURL(f) });
    }

    setPhotos((prev) => [...prev, ...next]);
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotos((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const validateStep = (targetStep: number): boolean => {
    setError("");
    if (targetStep === 0 && !productId) {
      setError("Please choose a package to continue.");
      return false;
    }
    if (targetStep === 1) {
      const validChildren = children.filter((c) => c.name.trim().length > 0);
      if (validChildren.length === 0) {
        setError("Please enter at least one child's first name.");
        return false;
      }
    }
    if (targetStep === 3) {
      if (!parentName.trim()) {
        setError("Please enter your name.");
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail.trim())) {
        setError("Please enter a valid email address.");
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(steps.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    setError("");
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    if (!validateStep(0) || !validateStep(1) || !validateStep(3)) return;
    setSubmitting(true);
    setError("");

    try {
      const cleanedChildren = children
        .map((c) => ({
          name: c.name.trim(),
          age: c.age.trim(),
          note: c.note.trim(),
        }))
        .filter((c) => c.name.length > 0);

      const formData = new FormData();
      formData.append(
        "payload",
        JSON.stringify({
          productId,
          languageCode: langCode,
          children: cleanedChildren,
          specialMessage: specialMessage.trim(),
          parentName: parentName.trim(),
          parentEmail: parentEmail.trim(),
        })
      );

      for (const p of photos) {
        formData.append("photos", p.file);
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit order.");
        setSubmitting(false);
        return;
      }

      setCompleted({
        orderNumber: data.orderNumber,
        checkoutUrl: data.checkoutUrl || "",
      });

      if (data.checkoutUrl) {
        // Redirect directly to Stripe Checkout URL (do not mutate signed Stripe URLs) or append order ref for static links
        try {
          if (data.stripeMode) {
            window.setTimeout(() => {
              window.location.href = data.checkoutUrl;
            }, 900);
          } else {
            const url = new URL(data.checkoutUrl);
            url.searchParams.set("order", data.orderNumber);
            window.setTimeout(() => {
              window.location.href = url.toString();
            }, 1500);
          }
        } catch {
          // Invalid URL fallback
        }
      }
    } catch {
      setError("Network error while saving your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (paidOrderNumber) {
    return (
      <div className="card-minimal mx-auto max-w-xl p-8 text-center sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F4EA] text-[#257A05]">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">
          Payment Confirmed — Thank You!
        </h2>
        <div className="mt-4 inline-flex items-center gap-2 rounded-control border border-border bg-bg px-4 py-2 text-sm">
          <span className="text-ink-muted">{ui.orderRefLabel}:</span>
          <strong className="font-mono font-semibold text-ink">{paidOrderNumber}</strong>
        </div>
        <p className="mt-5 text-sm leading-relaxed text-ink-muted">
          Your payment has been received and Santa&apos;s workshop is preparing your personalized
          greeting. We&apos;ve sent a confirmation email to your inbox.
        </p>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="card-minimal mx-auto max-w-xl p-8 text-center sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-display text-2xl font-semibold text-ink sm:text-3xl">
          {ui.orderSuccessTitle}
        </h2>
        <div className="mt-4 inline-flex items-center gap-2 rounded-control border border-border bg-bg px-4 py-2 text-sm">
          <span className="text-ink-muted">{ui.orderRefLabel}:</span>
          <strong className="font-mono font-semibold text-ink">
            {completed.orderNumber}
          </strong>
        </div>

        {completed.checkoutUrl ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm leading-relaxed text-ink-muted">
              {ui.orderSuccessRedirect}
            </p>
            <a
              href={completed.checkoutUrl}
              className="btn-primary inline-flex items-center gap-2"
            >
              <span>Proceed to Payment</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <p className="mt-6 text-sm leading-relaxed text-ink-muted">
            {ui.orderSuccessNoPayment}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* Step indicator */}
      <nav aria-label="Order progress" className="mb-8">
        <ol className="grid grid-cols-5 gap-2">
          {steps.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <li key={label} className="flex flex-col items-center text-center">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                    done
                      ? "bg-accent text-accent-contrast"
                      : current
                      ? "border-2 border-accent bg-surface text-accent"
                      : "border border-border bg-surface text-ink-muted"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" aria-hidden="true" /> : idx + 1}
                </span>
                <span
                  className={`mt-1.5 hidden text-xs sm:block ${
                    current ? "font-semibold text-ink" : "text-ink-muted"
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="card-minimal p-6 sm:p-8">
        {cancelledOrderNumber && (
          <div className="mb-6 rounded-control border border-[#FCA100]/50 bg-[#FFF9EB] px-4 py-3 text-sm text-ink">
            Payment for order <strong className="font-mono">{cancelledOrderNumber}</strong> was
            cancelled. You can submit a new order below or contact us to complete payment.
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-control border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            {error}
          </div>
        )}

        {/* STEP 0: PRODUCT */}
        {step === 0 && (
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {ui.selectProduct}
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {products.map((prod) => {
                const selected = prod.id === productId;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => setProductId(prod.id)}
                    aria-pressed={selected}
                    className={`flex flex-col rounded-card border p-5 text-left transition-all ${
                      selected
                        ? "border-accent bg-accent-soft/50 ring-2 ring-accent/30"
                        : "border-border bg-surface hover:border-ink-muted/40"
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <span className="font-display text-lg font-semibold text-ink">
                        {prod.name}
                      </span>
                      <span className="font-display text-lg font-semibold text-accent">
                        {formatMoney(prod.price, prod.currency)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                      {prod.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 1: CHILDREN (1-5) */}
        {step === 1 && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {ui.stepChildren} (1–5)
              </h2>
              {children.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddChild}
                  className="btn-secondary whitespace-nowrap px-3 py-2 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.addChild}</span>
                </button>
              )}
            </div>

            <div className="mt-6 space-y-5">
              {children.map((child, idx) => (
                <div
                  key={idx}
                  className="rounded-control border border-border bg-bg/60 p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gold">
                      Child #{idx + 1}
                    </span>
                    {children.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveChild(idx)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-accent"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{ui.removeChild}</span>
                      </button>
                    )}
                  </div>

                  <div className="mt-3 grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`child-name-${idx}`}
                        className="block text-xs font-medium text-ink"
                      >
                        {ui.childNameLabel} *
                      </label>
                      <input
                        id={`child-name-${idx}`}
                        type="text"
                        required
                        value={child.name}
                        onChange={(e) => handleUpdateChild(idx, "name", e.target.value)}
                        placeholder="e.g. Maya"
                        className="input-field mt-1.5"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`child-age-${idx}`}
                        className="block text-xs font-medium text-ink"
                      >
                        {ui.childAgeLabel}
                      </label>
                      <input
                        id={`child-age-${idx}`}
                        type="text"
                        value={child.age}
                        onChange={(e) => handleUpdateChild(idx, "age", e.target.value)}
                        placeholder="e.g. 6"
                        className="input-field mt-1.5"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <label
                      htmlFor={`child-note-${idx}`}
                      className="block text-xs font-medium text-ink"
                    >
                      {ui.childNoteLabel}
                    </label>
                    <input
                      id={`child-note-${idx}`}
                      type="text"
                      value={child.note}
                      onChange={(e) => handleUpdateChild(idx, "note", e.target.value)}
                      placeholder="e.g. Learned to ride a bike, loves painting"
                      className="input-field mt-1.5"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5">
              <label
                htmlFor="special-message"
                className="block text-xs font-medium text-ink"
              >
                {ui.specialMessageLabel}
              </label>
              <textarea
                id="special-message"
                rows={3}
                value={specialMessage}
                onChange={(e) => setSpecialMessage(e.target.value)}
                placeholder="Pronunciation tips or anything else Santa should mention..."
                className="input-field mt-1.5"
              />
            </div>
          </div>
        )}

        {/* STEP 2: PHOTOS (MAX 6) */}
        {step === 2 && (
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {ui.photosLabel}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">{ui.photosHelper}</p>

            <label
              htmlFor="order-photos"
              className="mt-6 flex cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed border-border bg-bg/60 px-6 py-10 text-center transition-colors hover:border-accent"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Upload className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-3 text-sm font-semibold text-ink">
                Click to choose photos ({photos.length}/{MAX_PHOTOS})
              </span>
              <span className="mt-1 text-xs text-ink-muted">
                JPG, PNG, WebP, or GIF · Max 5 MB per photo
              </span>
              <input
                id="order-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                disabled={photos.length >= MAX_PHOTOS}
                onChange={(e) => {
                  handlePhotoFiles(e.target.files);
                  e.target.value = "";
                }}
                className="sr-only"
              />
            </label>

            {photos.length > 0 && (
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {photos.map((p, idx) => (
                  <div
                    key={p.previewUrl}
                    className="group relative overflow-hidden rounded-control border border-border bg-surface"
                  >
                    <img
                      src={p.previewUrl}
                      alt={`Uploaded photo ${idx + 1}`}
                      className="aspect-square w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink/80 text-white hover:bg-accent"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <div className="truncate px-2.5 py-1.5 text-[11px] text-ink-muted">
                      {p.file.name}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {photos.length === 0 && (
              <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
                <ImagePlus className="h-4 w-4 text-gold" aria-hidden="true" />
                <span>Photos are optional — you can continue without uploading any.</span>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: PARENT EMAIL */}
        {step === 3 && (
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {ui.stepContact}
            </h2>
            <div className="mt-6 space-y-5">
              <div>
                <label htmlFor="parent-name" className="block text-xs font-medium text-ink">
                  {ui.parentNameLabel} *
                </label>
                <input
                  id="parent-name"
                  type="text"
                  required
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="Your full name"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="parent-email" className="block text-xs font-medium text-ink">
                  {ui.parentEmailLabel} *
                </label>
                <input
                  id="parent-email"
                  type="email"
                  required
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="input-field mt-1.5"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: REVIEW */}
        {step === 4 && (
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {ui.stepReview}
            </h2>

            <dl className="mt-6 divide-y divide-border rounded-control border border-border bg-bg/60 text-sm">
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <dt className="text-ink-muted">{ui.stepProduct}</dt>
                <dd className="font-semibold text-ink">
                  {selectedProduct
                    ? `${selectedProduct.name} (${formatMoney(
                        selectedProduct.price,
                        selectedProduct.currency
                      )})`
                    : "—"}
                </dd>
              </div>
              <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row">
                <dt className="text-ink-muted">{ui.stepChildren}</dt>
                <dd className="space-y-1 text-left font-medium text-ink sm:text-right">
                  {children
                    .filter((c) => c.name.trim())
                    .map((c, i) => (
                      <div key={i}>
                        {c.name}
                        {c.age ? ` (age ${c.age})` : ""}
                        {c.note ? ` — ${c.note}` : ""}
                      </div>
                    ))}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <dt className="text-ink-muted">{ui.stepPhotos}</dt>
                <dd className="font-medium text-ink">{photos.length} photo(s)</dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <dt className="text-ink-muted">{ui.parentNameLabel}</dt>
                <dd className="font-medium text-ink">{parentName}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <dt className="text-ink-muted">{ui.parentEmailLabel}</dt>
                <dd className="font-medium text-ink">{parentEmail}</dd>
              </div>
              {specialMessage.trim() && (
                <div className="px-5 py-4">
                  <dt className="text-ink-muted">{ui.specialMessageLabel}</dt>
                  <dd className="mt-1 text-ink">{specialMessage}</dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          {step > 0 ? (
            <button type="button" onClick={goBack} className="btn-secondary whitespace-nowrap px-4 sm:px-6">
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{ui.backButton}</span>
            </button>
          ) : (
            <span />
          )}

          {step < steps.length - 1 ? (
            <button type="button" onClick={goNext} className="btn-primary whitespace-nowrap px-5 sm:px-6">
              <span>{ui.nextButton}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="btn-primary whitespace-nowrap px-5 sm:px-7"
            >
              <span>{submitting ? "Saving..." : ui.submitOrderButton}</span>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
