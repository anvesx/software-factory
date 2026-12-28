/** A code host on this machine: a bare git repo and a folder of pull request records. */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import { addComment, mergePull, openPull, view } from './changes.ts';
import { recordsIn } from './records.ts';
import { refsOf } from './refs.ts';

export function localCodeHost(options: {
  remotePath: string;
  pullsDir: string;
  parentBranch: string;
}): CodeHost {
  const { remotePath, parentBranch } = options;
  const remote = path.resolve(remotePath);
  const records = recordsIn(path.resolve(options.pullsDir));
  const refs = refsOf(remote);
  const inTurn = oneAtATime();

  return {
    remoteUrl: pathToFileURL(remote).href,
    parentCommit: () => refs.headOf(parentBranch),
    getPullRequest: async (number) => view(await records.read(number), refs),
    openPullRequest: (request) => inTurn(() => openPull(records, refs, parentBranch, request)),
    /** Nobody reviews here: this host stands in for GitHub on one machine. */
    reviews: async () => [],
    comment: (number, text) => inTurn(() => addComment(records, number, text)),
    merge: (number, expectedCommit) =>
      inTurn(() => mergePull(records, refs, { parentBranch, number, expectedCommit })),
  };
}

/** Changes run one at a time, so two cannot take one number or lose each other's write. */
function oneAtATime() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(job: () => Promise<T>): Promise<T> => {
    const next = last.then(job, job);
    last = next;
    return next;
  };
}
