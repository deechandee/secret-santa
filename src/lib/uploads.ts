import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export const UPLOAD_ROOT = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(process.cwd(), "storage", "uploads");
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function detectImageTypeFromMagic(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // GIF: 47 49 46 38
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return "image/gif";
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function validateImageInMemory(file: File): Promise<{
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}> {
  if (file.size === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image exceeds the 5 MB size limit.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const detectedMime = detectImageTypeFromMagic(buffer);
  if (!detectedMime || !(detectedMime in ALLOWED_MIME_EXT)) {
    throw new Error("Only valid JPG, PNG, WebP, or GIF images are allowed.");
  }

  const ext = ALLOWED_MIME_EXT[detectedMime];
  const cleanOriginal = path
    .basename(file.name || `photo.${ext}`)
    .replace(/[^\w.\- ]/g, "_");

  return {
    originalName: cleanOriginal,
    mimeType: detectedMime,
    sizeBytes: buffer.length,
    buffer,
  };
}

export async function saveUploadedImage(
  file: File,
  folder: "media" | "orders"
): Promise<{
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
}> {
  if (file.size === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image exceeds the 5 MB size limit.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const detectedMime = detectImageTypeFromMagic(buffer);
  if (!detectedMime || !(detectedMime in ALLOWED_MIME_EXT)) {
    throw new Error("Only valid JPG, PNG, WebP, or GIF images are allowed.");
  }

  const ext = ALLOWED_MIME_EXT[detectedMime];
  const safeName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${ext}`;
  const targetDir = path.join(UPLOAD_ROOT, folder);
  await fs.mkdir(targetDir, { recursive: true });

  const fullPath = path.join(targetDir, safeName);
  await fs.writeFile(fullPath, buffer);

  const cleanOriginal = path.basename(file.name || `upload.${ext}`).replace(/[^\w.\- ]/g, "_");

  return {
    filename: safeName,
    originalName: cleanOriginal,
    mimeType: detectedMime,
    sizeBytes: buffer.length,
    url: `/api/files/${folder}/${safeName}`,
  };
}

export async function deleteUploadedImage(folder: "media" | "orders", filename: string) {
  const safeBasename = path.basename(filename);
  const fullPath = path.resolve(UPLOAD_ROOT, folder, safeBasename);
  const allowedBase = path.resolve(UPLOAD_ROOT, folder);
  if (!fullPath.startsWith(allowedBase + path.sep)) {
    throw new Error("Invalid file path");
  }
  await fs.unlink(fullPath).catch(() => {});
}

export function resolveSafeFilePath(folder: string, filename: string): string | null {
  if (folder !== "media" && folder !== "orders") return null;
  const safeName = path.basename(filename);
  if (safeName !== filename || !/^[a-zA-Z0-9._-]+$/.test(safeName)) return null;
  const fullPath = path.resolve(UPLOAD_ROOT, folder, safeName);
  const allowedBase = path.resolve(UPLOAD_ROOT, folder);
  if (!fullPath.startsWith(allowedBase + path.sep)) return null;
  return fullPath;
}
