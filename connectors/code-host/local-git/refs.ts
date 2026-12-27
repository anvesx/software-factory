/** The git side of the local code host: reading branch heads and moving `main` forward. */
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import { git } from '#packages/git-room/git.ts';
import { MissingBranch } from './errors.ts';

export function refsOf(remotePath: string) {
  const run = (...args: string[]) => git(['--git-dir', remotePath, ...args]);

  /** Matches the whole name, so text such as `main~1` is never read as a branch. */
  const headOf = async (branch: string): Promise<string> => {
    const ref = `refs/heads/${branch}`;
    const found = await run('for-each-ref', '--format=%(refname) %(objectname)', ref);
    const line = found.split('\n').find((each) => each.startsWith(`${ref} `));
    if (!line) throw new MissingBranch(branch);
    return line.slice(ref.length + 1);
  };

  /** Never rewrites `main`: the commit must contain it, and it must not move meanwhile. */
  const advanceMain = async (commit: string, number: number): Promise<void> => {
    const old = await headOf('main');
    await run('merge-base', '--is-ancestor', old, commit).catch((error) => {
      if (error.code === 1) throw new HeadMoved(number);
      throw error;
    });
    await run('update-ref', 'refs/heads/main', commit, old).catch(async (error) => {
      if ((await headOf('main')) !== old) throw new HeadMoved(number);
      throw error;
    });
  };

  return { headOf, advanceMain };
}
