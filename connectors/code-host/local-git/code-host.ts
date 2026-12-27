/** A code host on this machine: a bare git repo and a folder of pull request records. */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { CodeHost, PullRequest } from '#contracts/ports/work/code-host.ts';
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import { PullRequestClosed } from './errors.ts';
import type { Stored } from './records.ts';
import { recordsIn } from './records.ts';
import { refsOf } from './refs.ts';

export function localCodeHost(options: { remotePath: string; pullsDir: string }): CodeHost {
  const remotePath = path.resolve(options.remotePath);
  const records = recordsIn(path.resolve(options.pullsDir));
  const refs = refsOf(remotePath);

  /** Changes run one at a time, so two cannot take one number or lose each other's write. */
  let last: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(job: () => Promise<T>): Promise<T> => {
    const next = last.then(job, job);
    last = next;
    return next;
  };

  /** A merged pull request keeps its commit. Any other shows the branch as it is now. */
  const view = async ({ comments: _, ...pull }: Stored): Promise<PullRequest> =>
    pull.state === 'merged' ? pull : { ...pull, headCommit: await refs.headOf(pull.branch) };

  return {
    remoteUrl: pathToFileURL(remotePath).href,
    mainCommit: () => refs.headOf('main'),
    getPullRequest: async (number) => view(await records.read(number)),

    openPullRequest: ({ branch, title, body }) =>
      inTurn(async () => {
        const all = await records.all();
        const open = all.find((each) => each.branch === branch && each.state === 'open');
        if (open) {
          const refreshed = { ...open, title, body };
          await records.save(refreshed);
          return view(refreshed);
        }
        const headCommit = await refs.headOf(branch);
        const number = Math.max(0, ...all.map((each) => each.number)) + 1;
        const url = pathToFileURL(records.fileOf(number)).href;
        const pull = { number, url, branch, title, body, headCommit, state: 'open' as const };
        await records.save({ ...pull, comments: [] });
        return pull;
      }),

    /** Nobody reviews here: this host stands in for GitHub on one machine. */
    reviews: async () => [],

    comment: (number, text) =>
      inTurn(async () => {
        const record = await records.read(number);
        await records.save({ ...record, comments: [...record.comments, { text }] });
      }),

    merge: (number, expectedCommit) =>
      inTurn(async () => {
        const record = await records.read(number);
        if (record.state === 'closed') throw new PullRequestClosed(number);
        if ((await view(record)).headCommit !== expectedCommit) throw new HeadMoved(number);
        if (record.state === 'open') {
          await refs.advanceMain(expectedCommit, number);
          await records.save({ ...record, state: 'merged', headCommit: expectedCommit });
        }
        return expectedCommit;
      }),
  };
}
