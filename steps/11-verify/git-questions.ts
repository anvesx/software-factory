/** The questions git alone can answer: what changed, and whether the room still holds it. */
import { brokenRules } from '#packages/change-rules/rules.ts';
import type { Answer, Subject } from './answers.ts';
import { answer } from './answers.ts';

export async function rules({ repo, room, patch, plan, visible }: Subject): Promise<Answer[]> {
  const tests = visible.files.map((file) => file.path);
  const broken = brokenRules(await room.changes(patch.base, patch.commit), {
    allowedPaths: [...plan.paths, ...tests],
    protectedPaths: repo.protectedPaths,
    approvedTests: tests,
  });
  const kept = broken.length === 0;
  const same = (await room.treeOf(patch.commit)) === patch.tree;
  const found = broken.join('; ');
  return [
    answer('the change keeps the rules', kept, found, found),
    answer('the files match the patch', same, 'the commit does not hold the patch'),
  ];
}

/** Runs last, after the test files are gone again: anything else that differs is a lie. */
export async function unchanged({ room, patch }: Subject): Promise<Answer[]> {
  await room.git('add', '-A');
  const same = (await room.git('write-tree')).trim() === patch.tree;
  const problem = 'setup or a check changed the files in the room';
  return [answer('the room still holds the commit', same, problem)];
}
