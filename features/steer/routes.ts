/** The steering page's route: write a note for the builder. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { isFinal } from '#contracts/run-states/states.ts';
import { addSteerNote } from './note.ts';

export type SteerDeps = {
  store: RunStore;
  customerId: string;
  newId: () => string;
  now: () => Date;
};

const DONE = { ok: true };

export function steerRoutes({ store, customerId, newId, now }: SteerDeps): ApiRoute[] {
  return [
    {
      method: 'POST',
      path: '/api/runs/:id/steer',
      needs: 'steer',
      async handle({ me, params, body }) {
        const run = await runTakingNotes({ store, customerId }, params.id);
        const entry = { value: textIn(body), author: me.email, id: newId(), now: now() };
        await addSteerNote(store, run, entry);
        return DONE;
      },
    },
  ];
}

async function runTakingNotes(
  { store, customerId }: Pick<SteerDeps, 'store' | 'customerId'>,
  id = '',
): Promise<Run> {
  const run = await store.get(id);
  if (run === null || run.customerId !== customerId) throw new NotFound('There is no such run.');
  if (isFinal(run.state)) throw new BadRequest('This run is over.');
  return run;
}

function textIn(body: unknown): unknown {
  return typeof body === 'object' && body !== null && 'text' in body ? body.text : '';
}
