/** A card that names a branch is built from that branch and merged into it. `main` stays as it was. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { git } from '#packages/git-room/git.ts';
import { account } from '../stand-ins/github.ts';
import { mergeReady } from '../test-rig/merge-ready.ts';

test('a card with `Branch: dev` ends on dev only', { timeout: 300_000 }, async (t) => {
  let mainBefore = '';
  let devBefore = '';
  const { made, outside, requester, id } = await mergeReady(t, async (joined) => {
    mainBefore = await commitOf(joined.made.remotePath, 'main');
    devBefore = await addDevBranch(joined.made.remotePath);
    const { item } = joined.outside.pulse;
    Object.assign(item, { description: `Branch: dev\n\n${item.description}` });
  });

  outside.gitHub.approve(account('second-person'));
  await requester.until(id, (run) => run.state === 'closed');

  const remote = made.remotePath;
  assert.match(await git(['--git-dir', remote, 'show', 'dev:greet.mjs']), /wave/);
  assert.equal(await commitOf(remote, 'main'), mainBefore);
  // Fails unless the work really sits on top of what was on dev.
  await git(['--git-dir', remote, 'merge-base', '--is-ancestor', devBefore, 'dev']);
  assert.deepEqual(outside.unanswered, [], 'every outside call was one we know');
});

/** One commit ahead of `main`, so a run built from `main` cannot pass for one built from here. */
async function addDevBranch(remote: string): Promise<string> {
  const made = await git([
    ...['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '--git-dir', remote],
    ...['commit-tree', 'main^{tree}', '-p', 'main', '-m', 'Only on dev'],
  ]);
  await git(['--git-dir', remote, 'update-ref', 'refs/heads/dev', made.trim()]);
  return made.trim();
}

async function commitOf(remote: string, branch: string): Promise<string> {
  return (await git(['--git-dir', remote, 'rev-parse', branch])).trim();
}
