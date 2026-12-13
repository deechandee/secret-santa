"use client";

import { useState } from "react";
import { Mail, Send, Sparkles } from "lucide-react";
import type { UiStrings } from "@/lib/default-content";

interface LetterFormProps {
  langCode: string;
  ui: UiStrings;
}

export function LetterForm({ langCode, ui }: LetterFormProps) {
  const [childName, setChildName] = useState("");
  const [age, setAge] = useState("");
  const [goodDeed, setGoodDeed] = useState("");
  const [wishlist, setWishlist] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentToName, setSentToName] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childName,
          age,
          goodDeed,
          wishlist,
          parentEmail,
          languageCode: langCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send letter.");
      } else {
        setSentToName(childName.trim());
        setChildName("");
        setAge("");
        setGoodDeed("");
        setWishlist("");
        setParentEmail("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sentToName) {
    return (
      <div className="card-minimal mx-auto max-w-xl p-8 text-center sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-card">
          <Sparkles className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mt-6 font-display text-3xl font-semibold text-ink">
          {ui.letterSentTitle}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
          Dear <strong className="text-ink">{sentToName}</strong> — {ui.letterSentBody}
        </p>
        <button
          type="button"
          onClick={() => setSentToName(null)}
          className="btn-secondary mt-8"
        >
          {ui.letterSendAnother}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative mx-auto max-w-2xl overflow-hidden rounded-card border border-border bg-surface p-6 shadow-card sm:p-10"
    >
      {/* Decorative subtle top gold rule */}
      <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
          <Mail className="h-4 w-4" aria-hidden="true" />
          <span>North Pole Air Mail</span>
        </div>
        <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
          Free Keepsake Activity
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-control border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {error}
        </div>
      )}

      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="letter-name" className="block text-xs font-medium text-ink">
              {ui.letterChildName} *
            </label>
            <input
              id="letter-name"
              type="text"
              required
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              placeholder="e.g. Leo"
              className="input-field mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="letter-age" className="block text-xs font-medium text-ink">
              {ui.letterAge}
            </label>
            <input
              id="letter-age"
              type="text"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="e.g. 7"
              className="input-field mt-1.5"
            />
          </div>
        </div>

        <div>
          <label htmlFor="letter-deed" className="block text-xs font-medium text-ink">
            {ui.letterGoodDeed}
          </label>
          <input
            id="letter-deed"
            type="text"
            value={goodDeed}
            onChange={(e) => setGoodDeed(e.target.value)}
            placeholder="e.g. I helped my sister with her homework"
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="letter-wishlist" className="block text-xs font-medium text-ink">
            {ui.letterWishlist} *
          </label>
          <textarea
            id="letter-wishlist"
            required
            rows={4}
            value={wishlist}
            onChange={(e) => setWishlist(e.target.value)}
            placeholder="Dear Santa, this Christmas I am wishing for..."
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="letter-email" className="block text-xs font-medium text-ink">
            {ui.letterParentEmail}
          </label>
          <input
            id="letter-email"
            type="email"
            value={parentEmail}
            onChange={(e) => setParentEmail(e.target.value)}
            placeholder="parent@example.com"
            className="input-field mt-1.5"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary mt-8 w-full py-3.5 text-sm sm:text-base"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        <span>{submitting ? "Sending..." : ui.letterSendButton}</span>
      </button>
    </form>
  );
}
