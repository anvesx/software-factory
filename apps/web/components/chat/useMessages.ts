/** SWR timeline loader with polling and older-page loading. */
'use client';
import { useCallback } from 'react';
import useSWR from 'swr';
import type { ThreadMessages } from '#contracts/api/workspace/chat.ts';
import { api } from '@/lib/api';

export function useMessages(threadId: string) {
  const result = useSWR(path(threadId), load, {
    refreshInterval: pollEvery,
  });
  const older = useCallback(async () => {
    const first = result.data?.messages[0];
    if (!first || !result.data?.older) return;
    const page = await load(path(threadId, `?before=${first.seq}`));
    await result.mutate((current) => (current ? merge(page, current) : current), false);
  }, [result, threadId]);
  return { ...result, loadOlder: older };
}

function path(id: string, query = '') {
  return `/api/threads/${id}/messages${query}`;
}

function load(from: string) {
  return api<ThreadMessages>(from);
}

/** Declared here, not inline: SWR restarts its timer whenever this changes. Hidden tabs are skipped by SWR. */
function pollEvery(data: ThreadMessages | undefined) {
  return data?.answering || data?.composer.mode === 'steer' ? 2000 : 10000;
}

function merge(old: ThreadMessages, fresh: ThreadMessages) {
  const messages = [...old.messages, ...fresh.messages]
    .filter((item, index, all) => all.findIndex((row) => row.id === item.id) === index)
    .sort((a, b) => a.seq - b.seq);
  return { ...fresh, messages };
}
