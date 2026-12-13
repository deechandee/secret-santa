export function buildLocalePath(langCode: string, subPath: string): string {
  const normalized = subPath.startsWith("/") ? subPath : `/${subPath}`;
  if (langCode === "en") {
    return normalized === "" ? "/" : normalized;
  }
  if (normalized === "/") {
    return `/${langCode}`;
  }
  return `/${langCode}${normalized}`;
}
