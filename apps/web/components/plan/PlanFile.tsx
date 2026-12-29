/** The plan file attached to a stage card. Clicking it opens the plan beside the thread. */
'use client';
import { createContext, useContext } from 'react';
import type { ConsoleStage } from '#contracts/api/console.ts';
import { useRun } from '@/components/chat/run/useRun';
import { Icon } from '@/components/ui/Icon';

export const OpenPlan = createContext<() => void>(() => undefined);

type Props = { runId: string; stage: ConsoleStage };

export function PlanFile({ runId, stage }: Props) {
  const open = useContext(OpenPlan);
  const { data } = useRun(runId);
  if (stage !== 'plan' || !data?.plan) return null;
  return (
    <button className="plan-file" onClick={open} type="button">
      <Icon name="doc" size="sm" />
      <span>{data.ticketId}-plan.md</span>
    </button>
  );
}
