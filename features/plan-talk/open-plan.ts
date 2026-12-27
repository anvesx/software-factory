/** Finds the run and the plan a person is looking at. Every route of this feature starts here. */
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';

type Place = { store: RunStore; customerId: string };
export type FoundPlan = { run: Run; evidence: EvidenceLog; hash: string; open: boolean };

/** The plan, only when it still waits and is the one the person had on their screen. */
export async function findOpenPlan(
  place: Place,
  id: string | undefined,
  seenHash: unknown,
): Promise<FoundPlan> {
  const plan = await findPlan(place, id);
  if (!plan.open) throw new BadRequest('This plan is no longer waiting for an answer.');
  if (seenHash !== plan.hash) throw new BadRequest('The plan changed, look again.');
  return plan;
}

export async function findPlan({ store, customerId }: Place, id = ''): Promise<FoundPlan> {
  const run = await store.get(id);
  if (run === null || run.customerId !== customerId) throw new NotFound('There is no such run.');
  const evidence = store.evidence(run);
  const hash = await planHash(evidence);
  if (hash === null) throw new NotFound('This run has no plan yet.');
  return { run, evidence, hash, open: run.waitingFor === 'plan-approval' };
}

/** The comments and the talk about this plan, without those about earlier ones. */
export async function remarksOn({ evidence, hash }: FoundPlan) {
  const comments = (await evidence.all('plan-comment')).filter((c) => c.planHash === hash);
  const chat = (await evidence.all('plan-chat')).filter((m) => m.planHash === hash);
  const answering = typeof chat.at(-1)?.author === 'string';
  return { comments, chat, answering };
}
