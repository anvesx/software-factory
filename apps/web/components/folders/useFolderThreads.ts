/** One folder's threads, ten more on each ask, kept fresh while the folder is open. */
'use client';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import useSWRInfinite from 'swr/infinite';
import type { ThreadPage } from '#contracts/api/workspace/threads.ts';
import { folderThreads } from '@/lib/threads';
import { LISTS_CHANGED } from './menu/useChangeThread';

const STEP = 10;

export function useFolderThreads(folderId: string, open: boolean) {
  const list = useSWRInfinite(
    (page, previous: ThreadPage | null) => keyOf(open, folderId, page, previous),
    ([, , , cursor]) => folderThreads(folderId, pathOf(folderId, cursor)),
    { refreshInterval: 15000 },
  );
  useReloadOnChange(list.mutate);
  const [shown, setShown] = useState(STEP);
  const loaded = list.data?.flatMap((page) => page.threads) ?? [];
  const next = list.data?.at(-1)?.next;
  const showMore = () => {
    setShown(shown + STEP);
    if (next && loaded.length < shown + STEP) void list.setSize(list.size + 1);
  };
  return {
    threads: loaded.slice(0, shown),
    error: list.error,
    mutate: list.mutate,
    more: next || loaded.length > shown ? showMore : null,
  };
}

/** A bare mutate refetches every loaded page, not only the first. */
function useReloadOnChange(reload: () => unknown) {
  const { data: times } = useSWR<number>(LISTS_CHANGED, null);
  useEffect(() => {
    if (times) void reload();
  }, [times, reload]);
}

function keyOf(open: boolean, folderId: string, page: number, previous: ThreadPage | null) {
  if (!open || (previous && !previous.next)) return null;
  return ['/api/folders', folderId, page, previous?.next ?? null] as const;
}

function pathOf(folderId: string, cursor: string | null) {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  return `/api/folders/${folderId}/threads${query}`;
}
