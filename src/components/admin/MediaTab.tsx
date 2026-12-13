"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Image as ImageIcon, Trash2, Upload } from "lucide-react";
import type { AdminContextProps } from "./AdminShell";

interface MediaItem {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  category: string;
  createdAt: string;
}

export function MediaTab({ ctx }: { ctx: AdminContextProps }) {
  const [files, setFiles] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ctx.adminFetch("/api/admin/media");
      const json = await res.json();
      setFiles(json.files || []);
    } finally {
      setLoading(false);
    }
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("category", "media");
        const res = await ctx.adminFetch("/api/admin/media", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          ctx.notify(data.error || `Failed to upload ${file.name}`, "error");
        } else {
          ctx.notify(`Uploaded ${file.name}`);
        }
      }
      await load();
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this image from the media library?")) return;
    const res = await ctx.adminFetch(`/api/admin/media?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFiles((prev) => prev.filter((f) => f.id !== id));
      ctx.notify("Image deleted");
    } else {
      ctx.notify("Failed to delete image", "error");
    }
  };

  const handleSetLogo = async (url: string) => {
    const res = await ctx.adminFetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logoUrl: url }),
    });
    if (res.ok) ctx.notify("Logo updated");
    else ctx.notify("Failed to set logo", "error");
  };

  const handleCopy = (item: MediaItem) => {
    navigator.clipboard?.writeText(item.url).catch(() => {});
    setCopiedId(item.id);
    ctx.notify("Image URL copied");
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <label
        htmlFor="media-upload-input"
        className="flex cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed border-border bg-surface px-6 py-10 text-center transition-colors hover:border-accent"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Upload className="h-5 w-5" />
        </span>
        <span className="mt-3 text-sm font-semibold text-ink">
          {uploading ? "Uploading..." : "Upload images to Media Library"}
        </span>
        <span className="mt-1 text-xs text-ink-muted">
          JPG, PNG, WebP, or GIF · Max 5 MB · Validated &amp; given safe filenames
        </span>
        <input
          id="media-upload-input"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          disabled={uploading}
          onChange={(e) => {
            handleUpload(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />
      </label>

      {loading ? (
        <p className="text-sm text-ink-muted">Loading media...</p>
      ) : files.length === 0 ? (
        <div className="card-minimal flex flex-col items-center p-10 text-center text-ink-muted">
          <ImageIcon className="h-8 w-8 opacity-50" />
          <p className="mt-3 text-sm">No media uploaded yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {files.map((item) => (
            <div key={item.id} className="card-minimal overflow-hidden">
              <div className="aspect-[4/3] bg-bg">
                <img
                  src={item.url}
                  alt={item.originalName}
                  className="h-full w-full object-contain p-2"
                />
              </div>
              <div className="space-y-2 border-t border-border p-3">
                <p className="truncate text-xs font-medium text-ink" title={item.originalName}>
                  {item.originalName}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {(item.sizeBytes / 1024).toFixed(1)} KB · {item.mimeType.split("/")[1]}
                </p>
                <div className="flex items-center justify-between gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="btn-secondary px-2.5 py-1 text-[11px]"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>URL</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetLogo(item.url)}
                    className="btn-secondary px-2.5 py-1 text-[11px]"
                  >
                    Use as logo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Delete ${item.originalName}`}
                    className="rounded p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
