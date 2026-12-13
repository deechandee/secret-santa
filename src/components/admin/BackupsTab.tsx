"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { History, RotateCcw } from "lucide-react";
import type { AdminContextProps } from "./AdminShell";

interface BackupRow {
  id: string;
  summary: string;
  createdAt: string;
}

export function BackupsTab({ ctx }: { ctx: AdminContextProps }) {
  const router = useRouter();
  const [backups, setBackups] = useState<BackupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ctx.adminFetch("/api/admin/backups");
      const json = await res.json();
      setBackups(json.backups || []);
    } finally {
      setLoading(false);
    }
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRestore = async (backup: BackupRow) => {
    if (
      !window.confirm(
        `Restore content & settings to "${backup.summary}"? Your current state will also be auto-backed up before restoring.`
      )
    ) {
      return;
    }

    setRestoringId(backup.id);
    try {
      const res = await ctx.adminFetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backupId: backup.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        ctx.notify(data.error || "Restore failed", "error");
      } else {
        ctx.notify(`Restored version: ${data.restoredSummary}`);
        await load();
        router.refresh();
      }
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="card-minimal p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold">
            <History className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Automatic Content Backups (Last 20 Versions)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Every time you edit content, products, FAQs, reviews, statistics, languages, or
              settings, a full snapshot is automatically stored before saving. Restore any
              previous version with one click.
            </p>
          </div>
        </div>
      </div>

      <div className="card-minimal overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-ink-muted">Loading backup history...</p>
        ) : backups.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-muted">No backups yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {backups.map((b, idx) => (
              <li
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                    <span>{b.summary}</span>
                    {idx === 0 && (
                      <span className="inline-block whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-accent">
                        Latest Snapshot
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {new Date(b.createdAt).toLocaleString()}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={restoringId === b.id}
                  onClick={() => handleRestore(b)}
                  className="btn-secondary px-4 py-2 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{restoringId === b.id ? "Restoring..." : "Restore"}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
