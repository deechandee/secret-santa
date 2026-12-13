const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function normalizeHex(color: string | null | undefined, fallback = "#8B1E2D"): string {
  if (!color) return fallback;
  const trimmed = color.trim();
  if (HEX_RE.test(trimmed)) return trimmed.toUpperCase();
  return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex).slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function toRgbTriplet(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `${clamp(r)} ${clamp(g)} ${clamp(b)}`;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function buildAccentTokens(accentHex: string): Record<string, string> {
  const base = normalizeHex(accentHex);
  const [r, g, b] = hexToRgb(base);

  const hoverRgb: [number, number, number] = [r * 0.84, g * 0.84, b * 0.84];
  const hover = rgbToHex(...hoverRgb);

  const softRgb: [number, number, number] = [
    r * 0.1 + 250 * 0.9,
    g * 0.1 + 247 * 0.9,
    b * 0.1 + 242 * 0.9,
  ];
  const soft = rgbToHex(...softRgb);

  const lum = relativeLuminance([r, g, b]);
  const contrast = lum > 0.36 ? "#1C1917" : "#FFFFFF";
  const contrastRgb = lum > 0.36 ? "28 25 23" : "255 255 255";

  return {
    "--accent": base,
    "--accent-rgb": toRgbTriplet(r, g, b),
    "--accent-hover": hover,
    "--accent-hover-rgb": toRgbTriplet(...hoverRgb),
    "--accent-soft": soft,
    "--accent-soft-rgb": toRgbTriplet(...softRgb),
    "--accent-contrast": contrast,
    "--accent-contrast-rgb": contrastRgb,
  };
}
