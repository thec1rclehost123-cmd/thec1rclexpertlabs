interface Entry {
  readonly value: Promise<unknown>;
  readonly expiresAt: number;
}

/** Path and query come from visitors, so the cache must not grow without limit. */
const MAX_ENTRIES = 200;

/**
 * In-memory cache for public catalog reads. Every page view would otherwise
 * re-read the whole catalog from the database. When a refresh fails, the last
 * good answer is served again; with no earlier answer the error is thrown.
 */
export function createReadCache(now: () => number = Date.now) {
  const entries = new Map<string, Entry>();

  return function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
    const previous = entries.get(key);
    if (previous !== undefined && previous.expiresAt > now()) return previous.value as Promise<T>;

    const store = (value: Promise<T>, lifetimeMs: number) => {
      entries.delete(key);
      entries.set(key, { value, expiresAt: now() + lifetimeMs });
      const oldest = entries.keys().next().value;
      if (entries.size > MAX_ENTRIES && oldest !== undefined) entries.delete(oldest);
    };

    const refreshed: Promise<T> = load().catch((error: unknown) => {
      if (previous === undefined || !isServerFailure(error)) {
        if (entries.get(key)?.value === refreshed) entries.delete(key);
        throw error;
      }
      const lastGood = previous.value as Promise<T>;
      store(lastGood, RETRY_AFTER_MS);
      return lastGood;
    });
    store(refreshed, ttlMs);
    return refreshed;
  };
}

/** After a failed refresh, how long the last good answer is used before trying again. */
const RETRY_AFTER_MS = 30_000;

/** A 4xx is a real answer (for example "not found" after unpublishing), not an outage. */
function isServerFailure(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status !== 'number' || status >= 500 || status === 429;
}
