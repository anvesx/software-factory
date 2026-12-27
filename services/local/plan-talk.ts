/** Joins the plan page to this machine: who may act on a plan, and the agent that answers. */
import type { Run } from '#contracts/handoff/run.ts';
import { can } from '#features/access/access.ts';
import { sendBack } from '#features/needs-you/decisions.ts';
import { mayApprove } from '#features/needs-you/people.ts';
import { planTalkRoutes } from '#features/plan-talk/routes.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { planAnswerer } from '#services/plan-talk/answerer.ts';
import type { Parts } from './parts.ts';
import { newSecret } from './stores.ts';

const FIVE_MINUTES = 300_000;

/** What the person who owns the run is connected to. */
export async function worldOf(parts: Parts, run: Pick<Run, 'ownerId'>) {
  if (!run.ownerId) throw new Error('This run has no owner');
  return parts.worlds.full(run.ownerId);
}

export function planRoutes(parts: Parts) {
  const { store, signer, customerId } = parts;
  return planTalkRoutes({
    ...{ store, customerId, can, newId: newSecret },
    mayApprove: (run, email) => mayApprove(store, run, store.evidence(run), email),
    titleOf: async (run) => {
      const { tickets } = await worldOf(parts, run);
      return (await tickets.get(run.ticketId)).title;
    },
    sendBack: (run, email, planHash, text) =>
      sendBack(
        { store, signer },
        { run, evidence: store.evidence(run), email, value: planHash, text },
      ),
  });
}

/** The agent reads the same code the plan was made from, in a folder of its own. */
export function startAnswerer(parts: Parts) {
  const { store, customerId, workDir, agent, settings } = parts;
  return planAnswerer({
    ...{ store, customerId, timeoutMs: FIVE_MINUTES },
    helper: async (run) => {
      const { tickets, repo } = await worldOf(parts, run);
      const base = (await store.evidence(run).latest('diagnosis'))?.base;
      if (!base) throw new Error('This run has no diagnosis yet');
      const place = { workDir, runId: run.id, name: 'talk' as const };
      const room = await openRunRoom({ ...place, remoteUrl: repo.remoteUrl });
      await room.checkout(base);
      const ticket = await tickets.get(run.ticketId);
      return { ticket, agent, worker: settings.workers.reader, cwd: room.files };
    },
    log: (line) => console.error(line),
  });
}
