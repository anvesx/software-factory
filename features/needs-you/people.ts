/** Who may approve a merge: someone who neither asked for the work nor shaped it. A plan needs only the role. */
import { NotAllowed } from '#contracts/api/http.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';

export async function mayApproveMerge(
  store: RunStore,
  run: Run,
  evidence: EvidenceLog,
  email: string,
): Promise<void> {
  // A run has no requester field. Whoever starts it records the first event made by a person.
  const requester = (await store.events(run.id)).find((event) => event.actor !== 'factory')?.actor;
  if (!requester) throw new NotAllowed('Nobody can approve: this run has no recorded requester.');
  if (same(requester, email)) throw new NotAllowed('You asked for this work.');
  if ((await evidence.all('answer')).some((answer) => same(answer.author, email))) {
    throw new NotAllowed('You answered a question on this run.');
  }
  if ((await evidence.all('plan-note')).some((note) => same(note.author, email))) {
    throw new NotAllowed('You sent the plan back on this run.');
  }
  if ((await evidence.all('steer-note')).some((note) => same(note.author, email))) {
    throw new NotAllowed('You steered the work on this run.');
  }
}

function same(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}
