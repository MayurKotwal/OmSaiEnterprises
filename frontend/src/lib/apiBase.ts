/**
 * API origin for the Express backend. Set NEXT_PUBLIC_API_URL in .env.local if needed.
 * When the site is opened on localhost, defaults to the local API so ledger and payments use the same DB.
 */
export function getApiBaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://127.0.0.1:3000";
    }
  }
  return "http://72.61.245.17:3000";
}
