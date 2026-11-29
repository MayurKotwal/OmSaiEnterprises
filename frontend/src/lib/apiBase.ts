/**
 * API origin for the Express backend. Set NEXT_PUBLIC_API_URL in .env.local if needed.
 * On localhost, calls the API directly. On any other host (ngrok, LAN IP, production origin),
 * uses the Next.js rewrite `/webbuild/api-backend/*` → Express so HTTPS pages never call plain HTTP
 * (avoids mixed-content blocking).
 */
export function getApiBaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://127.0.0.1:3000";
    }
    const bp = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    return `${window.location.origin}${bp}/api-backend`;
  }
  return "http://72.61.245.17:3000";
}
