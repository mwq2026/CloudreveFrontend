const KNOWN_APP_SEGMENTS = [
  "/admin",
  "/home",
  "/portal",
  "/session",
  "/settings",
  "/vas",
  "/shares",
  "/tasks",
  "/downloads",
  "/connect",
  "/s/",
  "/f/",
];

/**
 * Detects the deployed base path prefix (e.g. "/Cloudreve" when hosted at
 * https://host/Cloudreve/admin/user, or "" when hosted at root "/").
 */
export function getAppBasePrefix(): string {
  const envBase = (import.meta.env?.BASE_URL || "/").trim();
  if (envBase && envBase !== "/" && envBase !== "./") {
    return envBase.replace(/\/+$/, "");
  }

  if (typeof window !== "undefined" && window.location?.pathname) {
    const pathname = window.location.pathname;
    for (const seg of KNOWN_APP_SEGMENTS) {
      const idx = pathname.indexOf(seg);
      if (idx > 0) {
        return pathname.slice(0, idx).replace(/\/+$/, "");
      }
    }
  }

  return "";
}

/**
 * Prefixes an app-root path (e.g. "/home?path=...", "/assets/ofv/core.mjs",
 * "/api/v4/portal/items/1/content") with the detected subpath prefix if any.
 */
export function resolveAppPath(path: string): string {
  if (!path || /^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const prefix = getAppBasePrefix();
  if (!prefix || normalized.startsWith(`${prefix}/`) || normalized === prefix) {
    return normalized;
  }
  return `${prefix}${normalized}`;
}
