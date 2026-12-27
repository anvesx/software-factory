/** Verifies every source in a study: quotes exist, commits match, impact covers users. */
import type { PlanStudy } from '#contracts/handoff/plan-study.ts';
import { isInsideAny } from '#packages/change-rules/inside.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { checkFindings } from '../checks/check-sources.ts';
import { usersOf } from './users.ts';

export async function checkStudy(
  room: GitRoom,
  base: string,
  study: PlanStudy,
  plannedPaths: string[],
): Promise<PlanStudy> {
  const checked = { ...study };
  checked.today = await checkFindings(room, base, study.today);
  checked.alreadyDone = await checkFindings(room, base, study.alreadyDone);
  checked.rules = await checkFindings(room, base, study.rules);
  await checkImpact(room, base, plannedPaths, study);
  return checked;
}

async function checkImpact(
  room: GitRoom,
  base: string,
  plannedPaths: string[],
  study: PlanStudy,
): Promise<void> {
  const impactPaths = study.impact.map((i) => i.path);
  for (const planned of plannedPaths) {
    const users = await usersOf(room, base, planned);
    for (const user of users) {
      if (!isInsideAny(user, plannedPaths) && !isInsideAny(user, impactPaths))
        throw new Error(`"impact" leaves out ${user}, which uses ${planned}`);
    }
  }
}
