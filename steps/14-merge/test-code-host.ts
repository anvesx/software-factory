/** A code host over a real bare repo, for this step's tests. It squashes, as GitHub does. */
import type { CodeHost, PullRequest } from '#contracts/ports/work/code-host.ts';
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import { git } from '#packages/git-room/git.ts';

export const BRANCH = 'factory/run-1';

export function testCodeHost(url: string) {
  const inRemote = async (...args: string[]) => (await git(['--git-dir', url, ...args])).trim();
  const mainCommit = () => inRemote('rev-parse', 'refs/heads/main');
  let merged: { head: string; commit: string } | null = null;

  const getPullRequest = async (number: number): Promise<PullRequest> => ({
    number,
    url: 'local/1',
    branch: BRANCH,
    title: 'Change',
    body: '',
    headCommit: merged?.head ?? (await inRemote('rev-parse', `refs/heads/${BRANCH}`)),
    state: merged ? 'merged' : 'open',
  });

  const host: CodeHost = {
    remoteUrl: url,
    mainCommit,
    getPullRequest,
    openPullRequest: () => getPullRequest(1),
    reviews: async () => [],
    comment: async () => {
      // Merge tests do not inspect comments.
    },
    async merge(number, expected) {
      const { headCommit: head } = await getPullRequest(number);
      if (head !== expected) throw new HeadMoved(number);
      if (merged) return merged.commit;
      const main = await mainCommit();
      await inRemote('merge-base', '--is-ancestor', main, head).catch(() => {
        throw new HeadMoved(number);
      });
      const commit = await inRemote('commit-tree', `${head}^{tree}`, '-p', main, '-m', 'Squash');
      await inRemote('update-ref', 'refs/heads/main', commit, main);
      merged = { head, commit };
      return commit;
    },
  };
  return host;
}
