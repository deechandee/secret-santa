"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { buildLocalePath } from "@/lib/locale-path";

interface CountdownTimerProps {
  deadlineIso: string;
  langCode: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaText: string;
  expiredText: string;
  labels: {
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

const TILE_ACCENTS = [
  "border-[#DD070F]/30 bg-[#FFF5F5] text-[#DD070F]",
  "border-[#FCA100]/45 bg-[#FFF9EB] text-[#B36B00]",
  "border-[#257A05]/30 bg-[#EEF9F1] text-[#102C19]",
  "border-[#1485B4]/30 bg-[#EFF8FD] text-[#0E5E80]",
];

function computeTimeLeft(targetMs: number): TimeLeft {
  const diff = targetMs - Date.now();
  if (Number.isNaN(targetMs) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, expired: false };
}

export function CountdownTimer({
  deadlineIso,
  langCode,
  eyebrow,
  title,
  subtitle,
  ctaText,
  expiredText,
  labels,
}: CountdownTimerProps) {
  const targetMs = deadlineIso ? Date.parse(deadlineIso) : NaN;
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    if (Number.isNaN(targetMs)) return;
    setTimeLeft(computeTimeLeft(targetMs));
    const timer = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(targetMs));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetMs]);

  if (!deadlineIso || Number.isNaN(targetMs)) {
    return null;
  }

  const units = timeLeft
    ? [
        { val: timeLeft.days, label: labels.days },
        { val: timeLeft.hours, label: labels.hours },
        { val: timeLeft.minutes, label: labels.minutes },
        { val: timeLeft.seconds, label: labels.seconds },
      ]
    : [
        { val: 0, label: labels.days },
        { val: 0, label: labels.hours },
        { val: 0, label: labels.minutes },
        { val: 0, label: labels.seconds },
      ];

  return (
    <section
      aria-labelledby="countdown-heading"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        {/* Colorful festive Santaroo ribbon */}
        <div
          className="h-2 w-full bg-gradient-to-r from-[#DD070F] via-[#FCA100] to-[#257A05]"
          aria-hidden="true"
        />

        <div className="p-8 text-center sm:p-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF3D6] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#9A5B00]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{eyebrow}</span>
          </div>
          <h2
            id="countdown-heading"
            className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
          >
            {title}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
            {subtitle}
          </p>

          {timeLeft?.expired ? (
            <p className="mt-8 rounded-control border border-border bg-bg px-6 py-4 text-sm text-ink-muted">
              {expiredText}
            </p>
          ) : (
            <>
              <div
                className="mx-auto mt-8 grid max-w-lg grid-cols-4 gap-3 sm:gap-4"
                aria-live="off"
              >
                {units.map((u, idx) => (
                  <div
                    key={u.label}
                    className={`rounded-control border px-2 py-4 sm:px-4 sm:py-5 ${
                      TILE_ACCENTS[idx % TILE_ACCENTS.length]
                    }`}
                  >
                    <div className="font-display text-2xl font-bold tabular-nums sm:text-4xl">
                      {String(u.val).padStart(2, "0")}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted sm:text-xs">
                      {u.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8">
                <Link href={buildLocalePath(langCode, "/order")} className="btn-primary px-8 py-3.5">
                  {ctaText}
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
