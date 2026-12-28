/** A code host over a real bare repo, for this step's tests. It squashes, as GitHub does. */
import type { CodeHost, PullRequest } from '#contracts/ports/work/code-host.ts';
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import { git } from '#packages/git-room/git.ts';

export const BRANCH = 'factory/run-1';
export const PARENT_BRANCH = 'main';

type InRemote = (...args: string[]) => Promise<string>;

export function testCodeHost(url: string, parentBranch: string = PARENT_BRANCH): CodeHost {
  const inRemote: InRemote = async (...args) => (await git(['--git-dir', url, ...args])).trim();
  let merged: { head: string; commit: string } | null = null;

  const getPullRequest = async (number: number): Promise<PullRequest> => ({
    ...{ number, url: 'local/1', branch: BRANCH, base: parentBranch, title: 'Change', body: '' },
    headCommit: merged?.head ?? (await inRemote('rev-parse', `refs/heads/${BRANCH}`)),
    state: merged ? 'merged' : 'open',
  });

  return {
    remoteUrl: url,
    parentCommit: () => inRemote('rev-parse', `refs/heads/${parentBranch}`),
    getPullRequest,
    openPullRequest: () => getPullRequest(1),
    reviews: async () => [],
    comment: async () => {
      // Merge tests do not inspect comments.
    },
    async merge(number, expected) {
      const { headCommit: head } = await getPullRequest(number);
      if (head !== expected) throw new HeadMoved(number);
      merged ??= { head, commit: await squash(inRemote, { number, head, parentBranch }) };
      return merged.commit;
    },
  };
}

async function squash(
  inRemote: InRemote,
  { number, head, parentBranch }: { number: number; head: string; parentBranch: string },
): Promise<string> {
  const ref = `refs/heads/${parentBranch}`;
  const parent = await inRemote('rev-parse', ref);
  await inRemote('merge-base', '--is-ancestor', parent, head).catch(() => {
    throw new HeadMoved(number);
  });
  const commit = await inRemote('commit-tree', `${head}^{tree}`, '-p', parent, '-m', 'Squash');
  await inRemote('update-ref', ref, commit, parent);
  return commit;
}
