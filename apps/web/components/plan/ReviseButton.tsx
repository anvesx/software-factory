/** Sends this version's comments and talk back to the planner. */
'use client';
import { useState } from 'react';
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import { api } from '@/lib/api';

type Props = { plan: PlanTalk; unsent: number; reload: () => Promise<unknown> };

export function ReviseButton({ plan, unsent, reload }: Props) {
  const { ask, asked, busy, refused } = useRevise(plan, reload);
  if (asked)
    return (
      <p className="empty" role="status">
        Sent to the planner. The chat shows how it goes.
      </p>
    );
  if (!plan.may.revise) return null;
  const reason = reasonAgainst(plan, unsent);
  return (
    <div className="comment-form">
      {(refused || reason) && (
        <p className="empty" role="alert">
          {refused || reason}
        </p>
      )}
      <div>
        <button
          className="btn outline sm"
          disabled={busy || Boolean(reason)}
          onClick={() => void ask()}
          type="button"
        >
          Ask for a new plan
        </button>
      </div>
    </div>
  );
}

function reasonAgainst({ answering, comments, chat }: PlanTalk, unsent: number) {
  if (answering) return 'The agent is still answering.';
  if (unsent) return 'Send or remove your waiting comments first.';
  if (![...comments, ...chat].some((said) => said.current))
    return 'Comment on the plan or ask about it first.';
  return '';
}

/** Mounted per plan version, so `asked` ends when the new plan arrives. */
function useRevise({ runId, planHash }: PlanTalk, reload: () => Promise<unknown>) {
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState('');
  const ask = async () => {
    setBusy(true);
    setRefused('');
    try {
      const body = JSON.stringify({ planHash });
      await api(`/api/runs/${runId}/plan/revise`, { body, method: 'POST' });
      setAsked(true);
      await reload();
    } catch (error) {
      setRefused(error instanceof Error ? error.message : 'The request failed.');
    }
    setBusy(false);
  };
  return { ask, asked, busy, refused };
}
