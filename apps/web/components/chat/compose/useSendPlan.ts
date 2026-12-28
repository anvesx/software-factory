/** Sends the queued plan comments as one batch, so a retry reuses the batch id. */
'use client';
import type { PlanSendResponse } from '#contracts/api/workspace/plan-send.ts';
import type { Draft, useDrafts } from '@/components/plan/usePlan';
import { api } from '@/lib/api';

type Drafts = ReturnType<typeof useDrafts>;

export function useSendPlan(runId: string | null, drafts: Drafts, sent: () => Promise<unknown>) {
  return async (note: string) => {
    if (!runId || !drafts.drafts.length) return;
    const planHash = sharedHash(drafts.drafts);
    const id = drafts.batchId ?? crypto.randomUUID();
    drafts.retry(id);
    await post(runId, {
      batchId: id,
      comments: drafts.drafts.map(({ quote, section, text }) => ({ quote, section, text })),
      note,
      planHash,
    });
    drafts.clear();
    await sent();
  };
}

function sharedHash(drafts: Draft[]) {
  const planHash = drafts[0]?.planHash;
  if (!planHash || drafts.some((draft) => draft.planHash !== planHash))
    throw new Error('Comments belong to different plan versions.');
  return planHash;
}

function post(runId: string, body: object) {
  const path = `/api/runs/${runId}/plan/send`;
  return api<PlanSendResponse>(path, { body: JSON.stringify(body), method: 'POST' });
}
