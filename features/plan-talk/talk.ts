/** Builds what the plan page shows: the whole plan, what was said about it, and what this person may do. */
import type { Action } from '#contracts/api/actions.ts';
import type { Me, Role } from '#contracts/api/console.ts';
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import { planFile } from '#packages/plan-text/plan-file.ts';
import type { FoundPlan } from './open-plan.ts';
import { remarksOn } from './open-plan.ts';

export type Rules = {
  can(role: Role, action: Action): boolean;
};

export async function planTalk(
  plan: FoundPlan,
  me: Me,
  title: string,
  rules: Rules,
): Promise<PlanTalk> {
  const { run, evidence, hash, open } = plan;
  const comments = await evidence.all('plan-comment');
  const chat = await evidence.all('plan-chat');
  const may = (action: Action) => open && rules.can(me.role, action);
  return {
    runId: run.id,
    ticketId: run.ticketId,
    title,
    text: await planFile(run.ticketId, title, evidence),
    planHash: hash,
    open,
    comments: comments.map(({ planHash, ...said }) => ({ ...said, current: planHash === hash })),
    chat: chat.map(({ planHash, ...said }) => ({ ...said, current: planHash === hash })),
    answering: open && (await remarksOn(plan)).answering,
    may: {
      talk: may('answer'),
      revise: may('send-back'),
      approve: may('approve-plan'),
    },
  };
}
