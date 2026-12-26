/** The change is read from whichever run's build room holds it. */
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import { git } from '#packages/git-room/git.ts';

export function diffFrom(workDir: string) {
  return async ({ base, commit }: EvidenceMap['patch']): Promise<string> => {
    for (const run of await readdir(workDir)) {
      const dir = path.join(workDir, run, 'build', 'git');
      try {
        return await git(['--git-dir', dir, 'diff', base, commit, '--']);
      } catch {
        // This run's room does not hold the commit.
      }
    }
    return 'The change is no longer on this machine.';
  };
}
