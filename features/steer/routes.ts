/** The steering page's route: write a note for the builder. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { isFinal } from '#contracts/run-states/states.ts';

export type SteerDeps = {
  store: RunStore;
  customerId: string;
  newId: () => string;
  now: () => Date;
};

const DONE = { ok: true };
const MAX_TEXT = 4000;

export function steerRoutes({ store, customerId, newId, now }: SteerDeps): ApiRoute[] {
  return [
    {
      method: 'POST',
      path: '/api/runs/:id/steer',
      needs: 'steer',
      async handle({ me, params, body }) {
        const run = await runTakingNotes({ store, customerId }, params.id);
        const text = noteIn(body);
        await store.evidence(run).add('steer-note', {
          id: newId(),
          author: me.email,
          text,
          at: now().toISOString(),
        });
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

function noteIn(body: unknown): string {
  const raw = typeof body === 'object' && body !== null && 'text' in body ? body.text : '';
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (text === '') throw new BadRequest('Write something first.');
  if (text.length > MAX_TEXT) throw new BadRequest('Keep it to 4,000 characters.');
  return text;
}
