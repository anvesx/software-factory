/** Lets a person pause, resume or stop a run. */

import type { Me } from '#contracts/api/console.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { AnyState } from '#contracts/run-states/states.ts';
import { IllegalMove, moveRun } from '#packages/run-moves/move.ts';

const MAX_TEXT = 500;

type Deps = { store: RunStore; customerId: string };
type Control = {
  name: 'pause' | 'resume' | 'stop';
  verb: string;
  target: (run: Run) => AnyState;
};

export function controlRoutes(deps: Deps): ApiRoute[] {
  return [
    controlRoute(deps, {
      name: 'pause',
      verb: 'Paused',
      target: (run) => otherThanNow(run, 'paused'),
    }),
    controlRoute(deps, { name: 'resume', verb: 'Resumed', target: whereItLeft }),
    controlRoute(deps, {
      name: 'stop',
      verb: 'Stopped',
      target: (run) => otherThanNow(run, 'cancelled'),
    }),
  ];
}

function controlRoute(deps: Deps, { name, verb, target }: Control): ApiRoute {
  return {
    method: 'POST',
    path: `/api/runs/:id/${name}`,
    needs: name === 'stop' ? 'stop' : 'pause',
    async handle({ me, params, body }) {
      const run = await deps.store.get(params.id ?? '');
      if (run?.customerId !== deps.customerId) throw new NotFound('No such run');
      const note = noteFor(verb, me, body);
      await moveRun(deps.store, run, { to: target(run), actor: me.email, note });
      return { ok: true };
    },
  };
}

function noteFor(verb: string, me: Me, body: unknown): string {
  const text = (body as { text?: unknown } | null | undefined)?.text ?? '';
  if (typeof text !== 'string' || text.length > MAX_TEXT) {
    throw new BadRequest(`The note must be text of at most ${MAX_TEXT} characters`);
  }
  const who = `${verb} by ${me.name} (${me.email})`;
  return text ? `${who}: ${text}` : who;
}

/** `moveRun` lets a run stay where it is, so a second pause or stop is refused here. */
function otherThanNow(run: Run, to: AnyState): AnyState {
  if (run.state === to) throw new IllegalMove(run, to);
  return to;
}

/** Only a paused run resumes: other side exits have a `resumeState` too. */
function whereItLeft(run: Run): AnyState {
  if (run.state !== 'paused' || !run.resumeState) {
    throw new IllegalMove(run, run.resumeState ?? 'paused');
  }
  return run.resumeState;
}
