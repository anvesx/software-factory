/** Usage data. It loads when the range changes and never polls. Prompts stay in memory only. */
'use client';
import useSWR from 'swr';
import type { RunCallsView, UsageDays, UsageView } from '#contracts/api/usage.ts';
import { get } from '../client';

const still = { revalidateOnFocus: false, revalidateOnReconnect: false };

export function useUsage(days: UsageDays) {
  const key = `/api/usage?days=${days}`;
  return useSWR(key, (path: string) => get<UsageView>(path), still);
}

export function useRunCalls(runId: string | null) {
  const key = runId ? `/api/usage/runs/${runId}` : null;
  return useSWR(key, (path: string) => get<RunCallsView>(path), still);
}
