"use client";

import { useState } from "react";
import { Film, Play, Sparkles } from "lucide-react";

interface SampleVideoPlayerProps {
  videoUrl: string;
  watchLabel: string;
  placeholderTitle: string;
  placeholderNote: string;
  caption?: string;
}

function parseVideoEmbed(url: string): { type: "iframe" | "video"; src: string } | null {
  const clean = url.trim();
  if (!clean) return null;

  try {
    const parsed = new URL(clean);
    const host = parsed.hostname.replace(/^www\./, "");

    // YouTube
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v) {
        return {
          type: "iframe",
          src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?rel=0`,
        };
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        if (id) {
          return {
            type: "iframe",
            src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`,
          };
        }
      }
      if (parsed.pathname.startsWith("/embed/")) {
        return { type: "iframe", src: clean };
      }
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      if (id) {
        return {
          type: "iframe",
          src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`,
        };
      }
    }

    // Vimeo
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return { type: "iframe", src: `https://player.vimeo.com/video/${id}?dnt=1` };
      }
    }
    if (host === "player.vimeo.com") {
      return { type: "iframe", src: clean };
    }

    // Direct video URL
    return { type: "video", src: clean };
  } catch {
    return null;
  }
}

export function SampleVideoPlayer({
  videoUrl,
  watchLabel,
  placeholderTitle,
  placeholderNote,
  caption,
}: SampleVideoPlayerProps) {
  const [active, setActive] = useState(false);
  const embed = parseVideoEmbed(videoUrl);

  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="relative aspect-video w-full bg-[#1F1A17]">
        {active && embed ? (
          embed.type === "iframe" ? (
            <iframe
              src={embed.src}
              title={watchLabel}
              className="h-full w-full border-0"
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              src={embed.src}
              controls
              preload="metadata"
              className="h-full w-full object-contain"
            />
          )
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-6 text-center">
            {/* Subtle festive warm vignette using CSS only */}
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                background:
                  "radial-gradient(circle at 50% 42%, var(--accent) 0%, transparent 65%)",
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute right-6 top-6 flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-[#F5EEDB] backdrop-blur-sm"
              aria-hidden="true"
            >
              <Sparkles className="h-3 w-3 text-[#E2C27B]" />
              <span>HD 1080p</span>
            </div>

            {embed ? (
              <button
                type="button"
                onClick={() => setActive(true)}
                aria-label={watchLabel}
                className="group relative z-10 flex flex-col items-center gap-4 focus-visible:outline-none"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-lifted transition-transform duration-200 group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-white/60">
                  <Play className="ml-1 h-8 w-8 fill-current" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
                  {watchLabel}
                </span>
              </button>
            ) : (
              <div className="relative z-10 max-w-md space-y-3">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#E2C27B]">
                  <Film className="h-7 w-7" aria-hidden="true" />
                </div>
                <p className="font-display text-xl font-medium text-white">
                  {placeholderTitle}
                </p>
                <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
                  {placeholderNote}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {caption && (
        <div className="flex items-center justify-between border-t border-border bg-surface px-5 py-3 text-xs text-ink-muted">
          <span>{caption}</span>
          <span className="font-medium text-gold">Secret Santa Studio</span>
        </div>
      )}
    </div>
  );
}
