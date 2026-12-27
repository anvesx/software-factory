/** What exactly an approval covers, in one place, so every step computes the same hash. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { fingerprint } from './fingerprint.ts';

/** Covers the ticket's request. Its status and comments may change during a run. */
export function ticketHash({ id, title, body, type, requester, allowedPaths }: Ticket): string {
  return fingerprint({ id, title, body, type, requester, allowedPaths });
}

/** Covers the plan and both test sets. Null until all three exist. */
export async function planHash(evidence: EvidenceLog): Promise<string | null> {
  const plan = await evidence.latest('plan');
  const visible = await evidence.latest('visible-tests');
  const hidden = await evidence.latest('hidden-tests');
  return plan && visible && hidden ? fingerprint({ plan, visible, hidden }) : null;
}
