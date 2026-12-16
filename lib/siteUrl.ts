import { headers } from "next/headers";

const DEFAULT_SITE_URL = "https://fastdelivery.in";

/**
 * Resolve the canonical site base URL without a trailing slash.
 * Uses env config first, then request Host headers, then a safe fallback.
 */
export function getSiteUrl(): string {
  const envUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, "");
  }

  try {
    const reqHeaders = headers();
    const host = reqHeaders.get("x-forwarded-host") || reqHeaders.get("host");
    if (host) {
      const proto =
        reqHeaders.get("x-forwarded-proto") ||
        (host.startsWith("localhost") || host.startsWith("127.0.0.1")
          ? "http"
          : "https");
      return `${proto}://${host}`.replace(/\/+$/, "");
    }
  } catch {
    // Fallback when called outside a request context
  }

  return DEFAULT_SITE_URL;
}
