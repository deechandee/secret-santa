"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import type { UiStrings } from "@/lib/default-content";

export function ContactForm({ ui }: { ui: UiStrings }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send message.");
      } else {
        setSent(true);
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="card-minimal p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 text-sm leading-relaxed text-ink">{ui.contactSuccess}</p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="btn-secondary mt-6 text-xs"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card-minimal p-6 sm:p-8">
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-control border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {error}
        </div>
      )}

      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="block text-xs font-medium text-ink">
              {ui.contactName} *
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="block text-xs font-medium text-ink">
              {ui.contactEmail} *
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field mt-1.5"
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-subject" className="block text-xs font-medium text-ink">
            {ui.contactSubject}
          </label>
          <input
            id="contact-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="contact-message" className="block text-xs font-medium text-ink">
            {ui.contactMessage} *
          </label>
          <textarea
            id="contact-message"
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full sm:w-auto">
        <Send className="h-4 w-4" aria-hidden="true" />
        <span>{submitting ? "Sending..." : ui.contactSend}</span>
      </button>
    </form>
  );
}
