/** The thread's run, read often while it can still change. */
'use client';
import useSWR from 'swr';
import type { RunDetail } from '#contracts/api/console.ts';
import { api } from '@/lib/api';

export function useRun(runId: string | null) {
  const key = runId ? (['run', runId] as const) : null;
  return useSWR(key, ([, id]) => api<RunDetail>(`/api/runs/${id}`), {
    refreshInterval: pollEvery,
  });
}

/** Declared here, not inline: SWR restarts its timer whenever this changes. Hidden tabs are skipped by SWR. */
function pollEvery(run: RunDetail | undefined) {
  return run && ['done', 'stopped'].includes(run.status) ? 0 : 5000;
}
