/** Merges a pull request at one exact commit, and accepts a merge that already happened. */
import { BaseMoved, HeadMoved } from '#contracts/ports/work/code-host.ts';
import type { restApi } from './api.ts';
import { GitHubFailed } from './api.ts';
import type { GitHubPull } from './pull-request.ts';

export async function merge(
  read: (number: number) => Promise<GitHubPull>,
  call: ReturnType<typeof restApi>,
  options: { root: string; number: number; expectedCommit: string; parentBranch: string },
): Promise<string> {
  const { root, number, expectedCommit, parentBranch } = options;
  const pull = await read(number);
  if (pull.base.ref !== parentBranch) throw new BaseMoved(number);
  const alreadyMerged = checkAlreadyMerged(pull, number, expectedCommit);
  if (alreadyMerged !== undefined) return alreadyMerged;
  try {
    const result = await call<{ sha: string }>('PUT', `${root}/pulls/${number}/merge`, {
      sha: expectedCommit,
      merge_method: 'squash',
    });
    return result.sha;
  } catch (error) {
    if (error instanceof GitHubFailed && error.status === 409) throw new HeadMoved(number);
    throw error;
  }
}

function checkAlreadyMerged(
  pull: GitHubPull,
  number: number,
  expectedCommit: string,
): string | undefined {
  if (!pull.merged_at) return undefined;
  // Something merged that nobody approved is not this merge having worked.
  if (pull.head.sha !== expectedCommit) throw new HeadMoved(number);
  return pull.merge_commit_sha ?? undefined;
}
