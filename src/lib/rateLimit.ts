/*
  A simple per-visitor limit for the AI route, so a stranger can't use up the AI credit.

  Each visitor (by IP address) gets LIMIT analyses per WINDOW. The counts live in
  the server's memory, so they reset when Vercel starts a fresh server, and each
  running server counts on its own. That is enough to stop casual misuse without
  adding a database. A stronger limit would need a shared store such as Redis.
*/

export const LIMIT = 10;
export const WINDOW_MS = 60 * 60 * 1000; // one hour

const visits = new Map<string, number[]>();

/** Records one analysis for this visitor. Returns false if they are over the limit. */
export function allowVisit(visitor: string, now = Date.now(), store = visits): boolean {
  const recent = (store.get(visitor) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    store.set(visitor, recent);
    return false;
  }
  recent.push(now);
  store.set(visitor, recent);
  if (store.size > 5000) {
    // forget visitors with nothing in the last hour, so memory stays small
    for (const [key, times] of store) if (times.every((t) => now - t >= WINDOW_MS)) store.delete(key);
  }
  return true;
}

/** The visitor's IP address, from the headers Vercel sets. */
export function visitorId(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}
