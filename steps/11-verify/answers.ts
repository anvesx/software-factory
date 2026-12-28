/** What every question in the clean room is asked about, and the shape of its answer. */
import type { CheckResult, Plan, TestSet } from '#contracts/handoff/evidence.ts';
import type { Patch } from '#contracts/handoff/patch.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { GitRoom } from '#packages/git-room/room.ts';

/** `problem` is what the builder is told when the check fails. */
export type Answer = CheckResult & { problem: string };

export type Subject = {
  sandbox: Sandbox;
  repo: RepoProfile;
  room: GitRoom;
  patch: Patch;
  plan: Plan;
  visible: TestSet;
  hidden: TestSet;
  backfill: boolean;
};

export const answer = (name: string, passed: boolean, problem: string, detail = ''): Answer => {
  return { name, passed, detail, problem };
};
