/** Plan query and browser-only comment drafts scoped to one person and run. */
'use client';
import useSWR from 'swr';
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import { api } from '@/lib/api';
import { useStoredDrafts } from './draftStore';

/** Where the quote sits in the rendered plan: block number and character offsets. */
export type Anchor = { n: number; start: number; end: number };
export type Draft = {
  id: string;
  section: string;
  quote: string;
  text: string;
  planHash: string;
  at?: Anchor;
};

export function usePlan(runId: string | null, open: boolean) {
  const key = open && runId ? (['plan', runId] as const) : null;
  return useSWR(key, ([, id]) => getPlan(id), {
    refreshInterval: pollEvery,
  });
}

function getPlan(runId: string) {
  return api<PlanTalk>(`/api/runs/${runId}/plan`);
}

/** Declared here, not inline: SWR restarts its timer whenever this changes. */
function pollEvery(data: PlanTalk | undefined) {
  return data?.answering ? 2000 : 15000;
}

export function useDrafts(email: string | undefined, runId: string | null) {
  const { drafts, batchId, update } = useStoredDrafts(email, runId);
  return {
    add: (draft: Omit<Draft, 'id'>) => update([...drafts, { ...draft, id: crypto.randomUUID() }]),
    batchId,
    clear: () => update([]),
    drafts,
    retry: (id: string) => update(drafts, id),
    remove: (id: string) => update(drafts.filter((draft) => draft.id !== id)),
  };
}
