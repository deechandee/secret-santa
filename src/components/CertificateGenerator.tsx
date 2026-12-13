"use client";

import { useState } from "react";
import { Award, Download, Sparkles } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import type { UiStrings } from "@/lib/default-content";

interface CertificateGeneratorProps {
  siteName: string;
  accentColor: string;
  ui: UiStrings;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/);
  let line = "";
  let currentY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
}

export function CertificateGenerator({
  siteName,
  accentColor,
  ui,
}: CertificateGeneratorProps) {
  const currentYear = String(new Date().getFullYear());
  const [childName, setChildName] = useState("");
  const [year, setYear] = useState(currentYear);
  const [customNote, setCustomNote] = useState("");
  const [generating, setGenerating] = useState(false);

  const displayName = childName.trim() || "Emma";

  const handleDownloadPdf = async () => {
    setGenerating(true);
    try {
      // Wait for fonts to be ready so Playfair Display / Noto Sans Sinhala render crisply
      if (document.fonts) {
        await document.fonts.ready;
      }

      const width = 1754; // A4 Landscape at 150 DPI
      const height = 1240;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unsupported");

      const accent = accentColor || "#8B1E2D";
      const gold = "#B89146";
      const ink = "#1C1917";
      const muted = "#57534E";

      // Warm parchment background
      ctx.fillStyle = "#FAF7F2";
      ctx.fillRect(0, 0, width, height);

      // Soft inner white card
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(72, 72, width - 144, height - 144);

      // Outer deep accent border
      ctx.strokeStyle = accent;
      ctx.lineWidth = 8;
      ctx.strokeRect(72, 72, width - 144, height - 144);

      // Inner gold filigree double border
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(96, 96, width - 192, height - 192);
      ctx.lineWidth = 1;
      ctx.strokeRect(108, 108, width - 216, height - 216);

      // Corner gold accents
      const corners = [
        [128, 128],
        [width - 128, 128],
        [128, height - 128],
        [width - 128, height - 128],
      ];
      ctx.fillStyle = gold;
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Header emblem
      ctx.textAlign = "center";
      ctx.fillStyle = gold;
      ctx.font = '600 24px "Plus Jakarta Sans", "Noto Sans Sinhala", sans-serif';
      ctx.fillText(`★   ${ui.certOfficialLine}   ★`, width / 2, 220);

      // Main Title
      ctx.fillStyle = accent;
      ctx.font = '700 72px "Playfair Display", "Noto Sans Sinhala", Georgia, serif';
      ctx.fillText(ui.certPreviewTitle, width / 2, 325);

      // Subtle gold divider
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 200, 365);
      ctx.lineTo(width / 2 + 200, 365);
      ctx.stroke();

      // Awarded to line
      ctx.fillStyle = muted;
      ctx.font = '500 28px "Plus Jakarta Sans", "Noto Sans Sinhala", sans-serif';
      ctx.fillText(ui.certAwardedTo, width / 2, 445);

      // Child's Name (highlighted)
      ctx.fillStyle = ink;
      ctx.font = '700 84px "Playfair Display", "Noto Sans Sinhala", Georgia, serif';
      ctx.fillText(displayName, width / 2, 565);

      // Underline beneath name
      ctx.strokeStyle = "#E7DFD3";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 360, 600);
      ctx.lineTo(width / 2 + 360, 600);
      ctx.stroke();

      // Certificate body text
      ctx.fillStyle = muted;
      ctx.font = '400 28px "Plus Jakarta Sans", "Noto Sans Sinhala", sans-serif';
      wrapText(ctx, ui.certBodyText, width / 2, 675, 1180, 44);

      // Optional custom praise note
      if (customNote.trim()) {
        ctx.fillStyle = accent;
        ctx.font = 'italic 500 30px "Playfair Display", "Noto Sans Sinhala", Georgia, serif';
        wrapText(ctx, `“${customNote.trim()}”`, width / 2, 815, 1120, 42);
      }

      // Gold wax seal circle on left/center-bottom
      const sealX = width / 2;
      const sealY = 980;
      ctx.beginPath();
      ctx.arc(sealX, sealY, 64, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = gold;
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = '700 26px "Playfair Display", Georgia, serif';
      ctx.fillText(year || currentYear, sealX, sealY - 4);
      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("OFFICIAL SEAL", sealX, sealY + 24);

      // Signature left
      ctx.strokeStyle = "#C7BFB2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(240, 1020);
      ctx.lineTo(620, 1020);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = 'italic 600 36px "Playfair Display", Georgia, serif';
      ctx.fillText("Santa Claus", 430, 1002);
      ctx.fillStyle = muted;
      ctx.font = '500 20px "Plus Jakarta Sans", "Noto Sans Sinhala", sans-serif';
      ctx.fillText(ui.certSignedBy, 430, 1055);

      // Date / Studio right
      ctx.beginPath();
      ctx.moveTo(width - 620, 1020);
      ctx.lineTo(width - 240, 1020);
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.font = '600 26px "Playfair Display", Georgia, serif';
      ctx.fillText(`December ${year || currentYear}`, width - 430, 1002);
      ctx.fillStyle = muted;
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(siteName, width - 430, 1055);

      const pngBytes = await new Promise<ArrayBuffer>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (!blob) reject(new Error("Could not export image"));
          else blob.arrayBuffer().then(resolve).catch(reject);
        }, "image/png");
      });

      const pdfDoc = await PDFDocument.create();
      pdfDoc.setTitle(`${displayName} - Official Nice List Certificate`);
      pdfDoc.setAuthor(siteName);

      // A4 Landscape in PDF points (841.89 x 595.28)
      const page = pdfDoc.addPage([841.89, 595.28]);
      const pngImage = await pdfDoc.embedPng(pngBytes);
      page.drawImage(pngImage, {
        x: 0,
        y: 0,
        width: 841.89,
        height: 595.28,
      });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as Uint8Array<ArrayBuffer>], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeFilename = displayName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "child";
      a.href = url;
      a.download = `nice-list-certificate-${safeFilename}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      console.error("PDF generation error:", err);
      alert("Could not generate PDF. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      {/* Form */}
      <div className="card-minimal p-6 sm:p-8 lg:col-span-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold">
          <Award className="h-4 w-4" aria-hidden="true" />
          <span>Instant Printable PDF</span>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <label htmlFor="cert-name" className="block text-xs font-medium text-ink">
              {ui.certChildNameLabel} *
            </label>
            <input
              id="cert-name"
              type="text"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              placeholder="e.g. Emma Fernando"
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="cert-year" className="block text-xs font-medium text-ink">
              {ui.certYearLabel}
            </label>
            <input
              id="cert-year"
              type="text"
              maxLength={8}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="cert-note" className="block text-xs font-medium text-ink">
              {ui.certNoteLabel}
            </label>
            <input
              id="cert-note"
              type="text"
              maxLength={120}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="e.g. For always sharing and helping at home"
              className="input-field mt-1.5"
            />
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleDownloadPdf}
            className="btn-primary w-full py-3.5 text-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{generating ? "Generating PDF..." : ui.certDownloadButton}</span>
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="lg:col-span-7">
        <div className="rounded-card border border-border bg-bg p-3 shadow-card sm:p-5">
          <div className="relative rounded-[10px] border-4 border-accent bg-surface p-5 text-center sm:p-8">
            <div className="rounded-[6px] border border-gold/60 px-4 py-6 sm:px-8 sm:py-10">
              <p className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold sm:text-xs">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>{ui.certOfficialLine}</span>
                <Sparkles className="h-3 w-3" aria-hidden="true" />
              </p>

              <h2 className="mt-3 font-display text-2xl font-semibold text-accent sm:text-4xl">
                {ui.certPreviewTitle}
              </h2>

              <div className="mx-auto my-4 h-px w-28 bg-gold/60" />

              <p className="text-xs text-ink-muted sm:text-sm">{ui.certAwardedTo}</p>

              <p className="mt-2 font-display text-3xl font-semibold text-ink sm:text-5xl">
                {displayName}
              </p>

              <div className="mx-auto mt-3 h-px w-56 bg-border" />

              <p className="mx-auto mt-4 max-w-md text-xs leading-relaxed text-ink-muted sm:text-sm">
                {ui.certBodyText}
              </p>

              {customNote.trim() && (
                <p className="mt-3 font-display text-sm italic text-accent sm:text-base">
                  “{customNote.trim()}”
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-around gap-4 border-t border-border/70 pt-6">
                <div className="text-center">
                  <p className="font-display text-lg italic text-accent">Santa Claus</p>
                  <p className="text-[11px] text-ink-muted">{ui.certSignedBy}</p>
                </div>

                <div className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-gold bg-accent text-accent-contrast shadow-soft">
                  <span className="font-display text-xs font-bold">{year || currentYear}</span>
                  <span className="text-[8px] uppercase tracking-wider">SEAL</span>
                </div>

                <div className="text-center">
                  <p className="font-display text-sm font-semibold text-ink">
                    December {year || currentYear}
                  </p>
                  <p className="text-[11px] text-ink-muted">{siteName}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
