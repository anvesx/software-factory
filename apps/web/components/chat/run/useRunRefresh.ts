/** Refetches the run trace now, so a pause or approval shows before the next poll. */
'use client';
import { useSWRConfig } from 'swr';

export function useRunRefresh(runId: string | null) {
  const { mutate } = useSWRConfig();
  return async () => {
    if (runId) await mutate(['trace', runId]);
  };
}
