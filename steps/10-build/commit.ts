/** Turns the agent's edits into one commit and says which rules that commit breaks. */
import type { TestFile } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { brokenRules } from '#packages/change-rules/rules.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { BASE_REF } from '#packages/run-rooms/run-rooms.ts';
import { runInRoom } from '#packages/test-run/run-tests.ts';

/** Commits without moving HEAD, so a crash before the rules check leaves HEAD good. */
export async function commitAside(
  sandbox: Sandbox,
  repo: RepoProfile,
  room: GitRoom,
  parent: string,
) {
  // A formatter may refuse broken code. The verify step's full check is what reports that.
  await runInRoom(sandbox, room.files, repo.tidy);
  await room.git('add', '-A');
  const tree = (await room.git('write-tree')).trim();
  return (await room.git('commit-tree', tree, '-p', parent, '-m', 'Build the change')).trim();
}

async function changedTests(room: GitRoom, commit: string, tests: TestFile[]) {
  const problems: string[] = [];
  for (const { path, content } of tests) {
    const there = await room.git('ls-tree', commit, '--', path);
    if (!there || (await room.git('show', `${commit}:${path}`)) !== content) {
      problems.push(`${path} is an approved test and must not change`);
    }
  }
  return problems;
}

export async function problemsIn(
  room: GitRoom,
  commit: string,
  {
    paths,
    tests,
    protectedPaths,
  }: { paths: string[]; tests: TestFile[]; protectedPaths: string[] },
): Promise<string[]> {
  const approvedTests = tests.map((file) => file.path);
  const allowedPaths = [...paths, ...approvedTests];
  const rules = { allowedPaths, protectedPaths, approvedTests };
  const broken = brokenRules(await room.changes(BASE_REF, commit), rules);
  return [...broken, ...(await changedTests(room, commit, tests))];
}
