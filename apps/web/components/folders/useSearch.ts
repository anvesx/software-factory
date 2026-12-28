/** Threads whose title matches the query, searched by the server. */
'use client';
import useSWR from 'swr';
import { searchThreads } from '@/lib/threads';

export function useSearch(query: string) {
  const key = query ? ['/api/threads', query] : null;
  const { data, error } = useSWR(key, () => searchThreads(query));
  return { threads: data?.threads, error };
}
