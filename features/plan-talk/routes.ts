/** The plan page's routes: read the plan, comment on it, ask the agent, ask for a new plan. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { findOpenPlan, findPlan } from './open-plan.ts';
import type { Fields } from './remarks.ts';
import { addComment, addQuestion } from './remarks.ts';
import { revisionNote } from './revise.ts';
import type { Rules } from './talk.ts';
import { planTalk } from './talk.ts';

export type PlanTalkDeps = Rules & {
  store: RunStore;
  customerId: string;
  titleOf(run: Run): Promise<string>;
  newId(): string;
  /** Sends the plan back with a note, so the planner writes a new one. */
  sendBack(run: Run, email: string, planHash: string, text: string): Promise<void>;
};

const PLAN = '/api/runs/:id/plan';
const DONE = { ok: true };

export function planTalkRoutes(deps: PlanTalkDeps): ApiRoute[] {
  return [
    {
      method: 'GET',
      path: PLAN,
      needs: 'view',
      async handle({ me, params }) {
        const plan = await findPlan(deps, params.id);
        return planTalk(plan, me, await deps.titleOf(plan.run), deps);
      },
    },
    {
      method: 'POST',
      path: `${PLAN}/comments`,
      needs: 'answer',
      async handle({ me, params, body }) {
        const fields = fieldsOf(body);
        const plan = await findOpenPlan(deps, params.id, fields.planHash);
        await addComment(plan, me.email, deps.newId(), fields);
        return DONE;
      },
    },
    {
      method: 'POST',
      path: `${PLAN}/ask`,
      needs: 'answer',
      async handle({ me, params, body }) {
        const fields = fieldsOf(body);
        const plan = await findOpenPlan(deps, params.id, fields.planHash);
        await addQuestion(plan, me.email, fields);
        return DONE;
      },
    },
    {
      method: 'POST',
      path: `${PLAN}/revise`,
      needs: 'send-back',
      async handle({ me, params, body }) {
        const plan = await findOpenPlan(deps, params.id, fieldsOf(body).planHash);
        await deps.sendBack(plan.run, me.email, plan.hash, await revisionNote(plan));
        return DONE;
      },
    },
  ];
}

const fieldsOf = (body: unknown): Fields =>
  typeof body === 'object' && body !== null ? (body as Fields) : {};
