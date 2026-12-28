/** Fetches a run trace, polls while it can change, and ticks the time since the last reply. */
'use client';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import type { RunStatus } from '#contracts/api/console.ts';
import type { TraceView } from '#contracts/api/trace.ts';
import { api } from '@/lib/api';

export function useTrace(runId: string) {
  return useSWR(['trace', runId] as const, ([, id]) => readTrace(id), {
    refreshInterval: pollEvery,
    compare: keep,
  });
}

/**
 * Declared here, not inline: SWR restarts its timer whenever this function changes. It asks once
 * before any data, so 0 then would never poll; a hidden tab is already skipped by SWR.
 */
function pollEvery(data: TraceView | undefined) {
  if (!data) return 2000;
  return data.status === 'done' ? 0 : delay(data.status) || 30_000;
}

export function delay(status: RunStatus) {
  if (status === 'working') return 2000;
  return ['waiting', 'paused'].includes(status) ? 10000 : 0;
}

/** True keeps what is on screen: the same value, or a reply older than it. */
function keep(current: TraceView | undefined, next: TraceView | undefined) {
  return current === next || (!!current && !!next && next.version < current.version);
}

function readTrace(runId: string) {
  return api<TraceView>(`/api/runs/${runId}/trace`);
}

/** Seconds since the server said `now`, counted only while something is running. */
export function useElapsed(now: string | undefined, ticking: boolean): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    setElapsed(0);
    if (!now || !ticking) return;
    const started = performance.now();
    const id = setInterval(() => setElapsed((performance.now() - started) / 1000), 1000);
    return () => clearInterval(id);
  }, [now, ticking]);
  return elapsed;
}
