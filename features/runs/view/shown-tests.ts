/** The tests one person may read. Hidden tests are for approvers who did not shape the work. */
import type { Me, RunDetail } from '#contracts/api/console.ts';
import { ROLES } from '#contracts/api/console.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import { samePerson, shapedBy } from '#packages/shaped-work/shaped-by.ts';

export async function shownTests(
  me: Me,
  requester: string,
  evidence: EvidenceLog,
): Promise<RunDetail['tests']> {
  const visible = (await evidence.latest('visible-tests'))?.files ?? [];
  const hidden = (await maySeeHidden(me, requester, evidence))
    ? ((await evidence.latest('hidden-tests'))?.files ?? [])
    : [];
  return [
    ...visible.map((file) => ({ ...file, set: 'visible' as const })),
    ...hidden.map((file) => ({ ...file, set: 'hidden' as const })),
  ];
}

/** Hidden tests are for approvers who neither asked for the work nor shaped it. */
export async function maySeeHidden(
  me: Me,
  requester: string,
  evidence: EvidenceLog,
): Promise<boolean> {
  if (ROLES.indexOf(me.role) < ROLES.indexOf('approver')) return false;
  if (samePerson(requester, me.email)) return false;
  return !(await shapedBy(evidence)).some((shaper) => samePerson(shaper.author, me.email));
}
