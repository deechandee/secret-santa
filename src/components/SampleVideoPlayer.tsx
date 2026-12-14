"use client";

import { useState } from "react";
import { Play, Sparkles } from "lucide-react";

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

    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return { type: "iframe", src: `https://player.vimeo.com/video/${id}?dnt=1` };
      }
    }
    if (host === "player.vimeo.com") {
      return { type: "iframe", src: clean };
    }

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
    <div className="overflow-hidden rounded-card border-2 border-[#FCA100]/45 bg-surface shadow-card">
      <div className="relative aspect-video w-full bg-[#8D070D]">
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
            {/* Colorful Santaroo festive poster artwork */}
            <img
              src="/images/hero-santaroo-stage.svg"
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            {/* High-contrast warm dark scrim so centered play UI & text remain AA readable */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-black/55 to-black/70"
              aria-hidden="true"
            />

            <div
              className="pointer-events-none absolute right-5 top-5 flex items-center gap-1.5 rounded-full bg-[#102C19]/90 px-3 py-1 text-[11px] font-semibold text-[#FDDC5C] shadow-soft"
              aria-hidden="true"
            >
              <Sparkles className="h-3 w-3" />
              <span>HD 1080p</span>
            </div>

            {embed ? (
              <button
                type="button"
                onClick={() => setActive(true)}
                aria-label={watchLabel}
                className="group relative z-10 flex flex-col items-center gap-4 focus-visible:outline-none"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-lifted ring-4 ring-white/40 transition-transform duration-200 group-hover:scale-105 group-focus-visible:ring-white">
                  <Play className="ml-1 h-8 w-8 fill-current" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-white px-5 py-2 text-sm font-bold text-ink shadow-card">
                  {watchLabel}
                </span>
              </button>
            ) : (
              <div className="relative z-10 max-w-md space-y-3 rounded-card bg-black/55 px-6 py-6 backdrop-blur-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white p-2 shadow-card">
                  <img
                    src="/brand/santaroo-icon.svg"
                    alt=""
                    aria-hidden="true"
                    className="h-full w-auto object-contain"
                  />
                </div>
                <p className="font-display text-xl font-bold text-white">
                  {placeholderTitle}
                </p>
                <p className="text-xs leading-relaxed text-white/90 sm:text-sm">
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
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <img
              src="/brand/santaroo-icon.svg"
              alt=""
              aria-hidden="true"
              className="h-4 w-auto"
            />
            <span>Santaroo Studio</span>
          </span>
        </div>
      )}
    </div>
  );
}
