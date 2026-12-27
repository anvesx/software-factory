/** Who may approve a merge: someone who neither asked for the work nor shaped it. A plan needs only the role. */
import { NotAllowed } from '#contracts/api/http.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { samePerson, shapedBy } from '#packages/shaped-work/shaped-by.ts';

export async function mayApproveMerge(
  store: RunStore,
  run: Run,
  evidence: EvidenceLog,
  email: string,
): Promise<void> {
  const requester = await requesterOf(store, run);
  if (!requester) throw new NotAllowed('Nobody can approve: this run has no recorded requester.');
  if (samePerson(requester, email)) throw new NotAllowed('You asked for this work.');
  const shaped = (await shapedBy(evidence)).find((shaper) => samePerson(shaper.author, email));
  if (shaped) throw new NotAllowed(shaped.how);
}

/** A run has no requester field. Whoever starts it records the first event made by a person. */
async function requesterOf(store: RunStore, run: Run): Promise<string | undefined> {
  return (await store.events(run.id)).find((event) => event.actor !== 'factory')?.actor;
}
