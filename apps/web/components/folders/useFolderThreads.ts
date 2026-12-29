/** One folder's threads, ten more on each ask, kept fresh while the folder is open. */
'use client';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import useSWRInfinite from 'swr/infinite';
import type { ThreadPage } from '#contracts/api/workspace/threads.ts';
import { folderThreads } from '@/lib/threads';
import { LISTS_CHANGED } from './menu/useChangeThread';

const STEP = 10;

export function useFolderThreads(folderId: string, open: boolean, status?: string) {
  const list = useSWRInfinite(
    (page, previous: ThreadPage | null) => keyOf({ open, folderId, status }, page, previous),
    ([, , , cursor, asked]) => folderThreads(folderId, pathOf(folderId, cursor, asked)),
    { refreshInterval: 15000, keepPreviousData: true },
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
    showing: list.data?.[0]?.showing,
    empty: list.data !== undefined && loaded.length === 0 && !next,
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

type Asked = { open: boolean; folderId: string; status: string | undefined };

function keyOf({ open, folderId, status }: Asked, page: number, previous: ThreadPage | null) {
  if (!open || (previous && !previous.next)) return null;
  return ['/api/folders', folderId, page, previous?.next ?? null, status] as const;
}

function pathOf(folderId: string, cursor: string | null, status: string | undefined) {
  const query = new URLSearchParams();
  if (cursor) query.set('cursor', cursor);
  if (status !== undefined) query.set('status', status);
  return `/api/folders/${folderId}/threads${query.size ? `?${query}` : ''}`;
}
