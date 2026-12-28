/** Runs data: the list (polled every 5 s while the tab is visible) and the run controls. */
'use client';
import useSWR from 'swr';
import type { RunDetail, RunSummary } from '#contracts/api/console.ts';
import { get, post } from '../client';

const runsKey = '/api/runs';
export type Control = 'pause' | 'resume' | 'stop';

/** SWR does not poll a hidden tab unless asked to, so one poller is all there is. */
export function useRuns() {
  return useSWR(runsKey, () => get<RunSummary[]>(runsKey), { refreshInterval: 5000 });
}

export function useDetail(id: string | null) {
  const key = id ? `${runsKey}/${id}` : null;
  const still = { revalidateOnFocus: false, revalidateOnReconnect: false };
  return useSWR(key, (path: string) => get<RunDetail>(path), still);
}

export function control(id: string, name: Control, text: string) {
  return post(`${runsKey}/${id}/${name}`, text ? { text } : {});
}

export function approve(id: string, action: 'approve-plan' | 'approve-merge', value: string) {
  return post(`${runsKey}/${id}/${action}`, { value });
}
