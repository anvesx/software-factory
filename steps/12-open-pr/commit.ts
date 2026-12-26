/** Makes the one commit that leaves the factory. `git()` fixes the author, so this sets its own. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const NAME = 'Factory';
const EMAIL = 'factory@localhost';

type Commit = { gitDir: string; tree: string; base: string; message: string; at: Date };

export async function cleanCommit({ gitDir, tree, base, message, at }: Commit): Promise<string> {
  const date = `@${Math.floor(at.getTime() / 1000)} +0000`;
  const env = {
    PATH: process.env.PATH,
    HOME: '/nonexistent',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_AUTHOR_NAME: NAME,
    GIT_AUTHOR_EMAIL: EMAIL,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: NAME,
    GIT_COMMITTER_EMAIL: EMAIL,
    GIT_COMMITTER_DATE: date,
  };
  const args = ['--git-dir', gitDir, 'commit-tree', tree, '-p', base, '-m', message];
  const { stdout } = await run('git', args, { env });
  return stdout.trim();
}
