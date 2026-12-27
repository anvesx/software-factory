/** The steering page's route: write a note for the builder. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { isFinal } from '#contracts/run-states/states.ts';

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
        const run = await store.get(params.id ?? '');
        if (run === null || run.customerId !== customerId) {
          throw new NotFound('There is no such run.');
        }
        if (isFinal(run.state)) throw new BadRequest('This run is over.');
        const raw = typeof body === 'object' && body !== null && 'text' in body ? body.text : '';
        if (typeof raw !== 'string') throw new BadRequest('Write something first.');
        const text = raw.trim();
        if (text === '') throw new BadRequest('Write something first.');
        if (text.length > 4000) throw new BadRequest('Keep it to 4,000 characters.');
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
