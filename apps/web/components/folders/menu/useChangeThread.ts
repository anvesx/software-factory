/** Renames, moves or archives a thread, reloads what lists it, and says what happened. */
'use client';
import useSWR, { useSWRConfig } from 'swr';
import type { ThreadChange } from '#contracts/api/workspace/threads.ts';
import { changeThread } from '@/lib/threads';

export type Notice = { text: string; undo?: { id: string } };

const LISTS = ['/api/folders', '/api/threads', 'thread'];
export const LISTS_CHANGED = 'lists-changed';

export function useChangeThread() {
  const { say } = useNotice();
  const reload = useReloadThreads();
  const change = async (id: string, body: ThreadChange) => {
    await changeThread(id, body);
    await reload();
  };
  /** For the menu, which has closed by the time the server answers. */
  const attempt = async (id: string, body: ThreadChange, done: Notice | null) => {
    try {
      await change(id, body);
      say(done);
    } catch (error) {
      say({ text: error instanceof Error ? error.message : 'That did not work.' });
    }
  };
  return { change, attempt };
}

export function useReloadThreads() {
  const { mutate } = useSWRConfig();
  return () => {
    // The filter below never matches paged lists, so they watch this counter instead.
    void mutate(LISTS_CHANGED, (times = 0) => times + 1, { revalidate: false });
    return mutate((key) => LISTS.includes(Array.isArray(key) ? key[0] : key));
  };
}

/** One notice for the sidebar, kept outside the rows: an archived row is gone. */
export function useNotice() {
  const { data, mutate } = useSWR<Notice | null>('thread-notice', null);
  return { notice: data, say: (notice: Notice | null) => void mutate(notice, false) };
}
