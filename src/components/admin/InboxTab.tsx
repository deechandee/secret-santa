"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Mail, Sparkles } from "lucide-react";
import type { AdminContextProps } from "./AdminShell";

interface ContactMsg {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface LetterRow {
  id: string;
  childName: string;
  age: string;
  goodDeed: string;
  wishlist: string;
  parentEmail: string;
  languageCode: string;
  createdAt: string;
}

export function InboxTab({ ctx }: { ctx: AdminContextProps }) {
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [letters, setLetters] = useState<LetterRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ctx.adminFetch("/api/admin/messages");
      const json = await res.json();
      setMessages(json.messages || []);
      setLetters(json.letters || []);
    } finally {
      setLoading(false);
    }
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRead = async (msg: ContactMsg) => {
    const res = await ctx.adminFetch("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: msg.id, isRead: !msg.isRead }),
    });
    if (res.ok) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, isRead: !m.isRead } : m))
      );
    }
  };

  if (loading) return <p className="text-sm text-ink-muted">Loading inbox...</p>;

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-accent" />
          <h2 className="font-display text-xl font-semibold text-ink">
            Contact Messages ({messages.length})
          </h2>
        </div>

        {messages.length === 0 ? (
          <div className="card-minimal p-6 text-center text-sm text-ink-muted">
            No contact messages received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`card-minimal p-5 ${m.isRead ? "opacity-75" : "border-accent/40"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {m.subject || "(No subject)"}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {m.name} · {m.email} · {new Date(m.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleRead(m)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{m.isRead ? "Mark unread" : "Mark read"}</span>
                  </button>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-ink">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4 border-t border-border pt-8">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-gold" />
          <h2 className="font-display text-xl font-semibold text-ink">
            Free Letters to Santa ({letters.length})
          </h2>
        </div>

        {letters.length === 0 ? (
          <div className="card-minimal p-6 text-center text-sm text-ink-muted">
            No letters submitted yet.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {letters.map((l) => (
              <div key={l.id} className="card-minimal space-y-2 p-5 text-sm">
                <div className="flex items-center justify-between">
                  <p className="font-display text-lg font-semibold text-ink">
                    {l.childName} {l.age ? `(age ${l.age})` : ""}
                  </p>
                  <span className="text-xs text-ink-muted">
                    {new Date(l.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {l.goodDeed && (
                  <p className="text-xs text-ink-muted">
                    <strong>Good deed:</strong> {l.goodDeed}
                  </p>
                )}
                <p className="whitespace-pre-line text-sm text-ink">{l.wishlist}</p>
                {l.parentEmail && (
                  <p className="pt-1 text-xs text-ink-muted">Parent: {l.parentEmail}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
