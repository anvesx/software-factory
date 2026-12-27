/** The four routes of `docs/api.md` for what a person decides about a run. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { NotFound } from '#contracts/api/http.ts';
import type { Deps } from './decisions.ts';
import { answer, approveMerge, approvePlan, sendBackTyped } from './decisions.ts';

const DECISIONS = {
  answer,
  'send-back': sendBackTyped,
  'approve-plan': approvePlan,
  'approve-merge': approveMerge,
} as const;

/** `customerId` is here because a signed-in person carries none. No record holds a time yet. */
export function decisionRoutes(deps: Deps & { customerId: string; now: () => Date }): ApiRoute[] {
  return (Object.keys(DECISIONS) as (keyof typeof DECISIONS)[]).map((action) => ({
    method: 'POST',
    path: `/api/runs/:id/${action}`,
    needs: action,
    async handle({ me, params, body }) {
      const run = await deps.store.get(params.id ?? '');
      if (run?.customerId !== deps.customerId) throw new NotFound('There is no such run.');
      const { value, text } = (body ?? {}) as { value?: unknown; text?: unknown };
      const evidence = deps.store.evidence(run);
      await DECISIONS[action](deps, { run, evidence, email: me.email, value, text });
      return { ok: true };
    },
  }));
}
