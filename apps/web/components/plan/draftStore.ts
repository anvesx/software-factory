/** Comment drafts in session storage, shared live by the plan pane and the chat composer. */
'use client';
import { useCallback, useSyncExternalStore } from 'react';
import type { Draft } from './usePlan';

type Stored = { drafts: Draft[]; batchId: string | null };

const EMPTY: Stored = { drafts: [], batchId: null };
const cache = new Map<string, Stored>();
const listeners = new Set<() => void>();

export function useStoredDrafts(email: string | undefined, runId: string | null) {
  const key = email && runId ? `plan:${email}:${runId}` : null;
  const stored = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY,
  );
  const update = useCallback(
    (drafts: Draft[], batchId: string | null = null) => write(key, { drafts, batchId }),
    [key],
  );
  return { ...stored, update };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function read(key: string | null): Stored {
  if (!key) return EMPTY;
  const known = cache.get(key) ?? load(key);
  cache.set(key, known);
  return known;
}

function load(key: string): Stored {
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) ?? '[]') as Draft[] | Stored;
    if (Array.isArray(stored)) return { drafts: stored, batchId: null };
    return { drafts: stored.drafts, batchId: stored.batchId };
  } catch {
    return EMPTY;
  }
}

function write(key: string | null, next: Stored) {
  if (!key) return;
  cache.set(key, next);
  save(key, next);
  for (const listener of listeners) listener();
}

function save(key: string, next: Stored) {
  try {
    sessionStorage.setItem(key, JSON.stringify(next));
  } catch {
    return; /* Storage may be full or blocked; the drafts stay in memory. */
  }
}
