/** Keeps each answer for a while. Callers who ask at the same time share one question. */
type Kept<T> = { answer: Promise<T>; until: number };

export function remember<T>({ keepMs, now }: { keepMs: number; now: () => number }) {
  const kept = new Map<string, Kept<T>>();

  function dropOld(): void {
    for (const [key, { until }] of kept) {
      if (until <= now()) kept.delete(key);
    }
  }

  async function ask(key: string, make: () => Promise<T>): Promise<T> {
    dropOld();
    const known = kept.get(key);
    if (known) return known.answer;

    const fresh = { answer: make(), until: now() + keepMs };
    kept.set(key, fresh);
    try {
      return await fresh.answer;
    } catch (error) {
      // A failure is not kept, but a newer answer under the same key is.
      if (kept.get(key) === fresh) kept.delete(key);
      throw error;
    }
  }

  return Object.assign(ask, { size: () => kept.size });
}
