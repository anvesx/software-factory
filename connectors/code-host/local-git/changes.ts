/** Pull request changes: open, comment, merge. */
import { pathToFileURL } from 'node:url';
import type { CodeHost, PullRequest } from '#contracts/ports/work/code-host.ts';
import { BaseMoved, HeadMoved } from '#contracts/ports/work/code-host.ts';
import { PullRequestClosed } from './errors.ts';
import type { recordsIn, Stored } from './records.ts';
import type { refsOf } from './refs.ts';

export async function openPull(
  records: ReturnType<typeof recordsIn>,
  refs: ReturnType<typeof refsOf>,
  parentBranch: string,
  { branch, title, body }: Parameters<CodeHost['openPullRequest']>[0],
): Promise<PullRequest> {
  const all = await records.all();
  const open = all.find((each) => each.branch === branch && each.state === 'open');
  if (open) {
    const refreshed = { ...open, title, body, base: parentBranch };
    await records.save(refreshed);
    return view(refreshed, refs);
  }
  const headCommit = await refs.headOf(branch);
  const number = Math.max(0, ...all.map((each) => each.number)) + 1;
  const url = pathToFileURL(records.fileOf(number)).href;
  const pull = {
    number,
    url,
    branch,
    base: parentBranch,
    title,
    body,
    headCommit,
    state: 'open' as const,
  };
  await records.save({ ...pull, comments: [] });
  return pull;
}

/** A merged pull request keeps its commit. Any other shows the branch as it is now. */
export async function view(
  { comments: _, ...pull }: Stored,
  refs: ReturnType<typeof refsOf>,
): Promise<PullRequest> {
  return pull.state === 'merged' ? pull : { ...pull, headCommit: await refs.headOf(pull.branch) };
}

export async function addComment(
  records: ReturnType<typeof recordsIn>,
  number: number,
  text: string,
): Promise<void> {
  const record = await records.read(number);
  await records.save({ ...record, comments: [...record.comments, { text }] });
}

export async function mergePull(
  records: ReturnType<typeof recordsIn>,
  refs: ReturnType<typeof refsOf>,
  options: { parentBranch: string; number: number; expectedCommit: string },
): Promise<string> {
  const { parentBranch, number, expectedCommit } = options;
  const record = await records.read(number);
  if (record.state === 'closed') throw new PullRequestClosed(number);
  if (record.base !== parentBranch) throw new BaseMoved(number);
  if ((await view(record, refs)).headCommit !== expectedCommit) throw new HeadMoved(number);
  if (record.state === 'open') {
    await refs.advance(parentBranch, expectedCommit, number);
    await records.save({ ...record, state: 'merged', headCommit: expectedCommit });
  }
  return expectedCommit;
}
