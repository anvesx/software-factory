/** Older pages beyond the first, and the message when an action fails. */
'use client';
import { useState } from 'react';
import type { NotificationView } from '#contracts/api/workspace/notifications.ts';
import { loadOlder, useNotifications } from './useNotifications';

type Older = { items: NotificationView[]; next: string | null };

export function useOlder() {
  const { data, error, isLoading, mutate } = useNotifications();
  const [older, setOlder] = useState<Older | null>(null);
  const [failure, setFailure] = useState('');
  const items = [...(data?.items ?? []), ...(older?.items ?? [])];
  const next = older ? older.next : (data?.nextBefore ?? null);
  const attempt = (work: () => Promise<unknown>) => run(work, setFailure, mutate);
  const showOlder = () => attempt(async () => setOlder(await fetchOlder(older, next)));
  return { attempt, data, error, failure, isLoading, items, mutate, next, showOlder };
}

async function run(
  work: () => Promise<unknown>,
  fail: (text: string) => void,
  refresh: () => Promise<unknown>,
) {
  try {
    fail('');
    await work();
  } catch (error) {
    fail(error instanceof Error ? error.message : 'The request failed.');
  }
  await refresh();
}

async function fetchOlder(older: Older | null, next: string | null) {
  const page = await loadOlder(next ?? '');
  return { items: [...(older?.items ?? []), ...page.items], next: page.nextBefore };
}
