/** An owner presses Approve on GitHub, and the whole factory merges. Only the outside is fake. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import type { RunDetail } from '#contracts/api/console.ts';
import { account } from '../stand-ins/github.ts';
import { mergeReady } from '../test-rig/merge-ready.ts';

test('an approval on GitHub merges, but not the requester’s', { timeout: 300_000 }, async (t) => {
  const { made, outside, requester, id } = await mergeReady(t);

  outside.gitHub.approve(account('signed-in'));
  const refusal = await commentAbout(outside.gitHub.comments, 'does not count');
  assert.match(refusal, /ana/);
  const still = (await requester.get(`/api/runs/${id}`)) as RunDetail;
  assert.equal(still.waitingFor, 'merge-approval');

  outside.gitHub.approve(account('second-person'));
  await requester.until(id, (run) => run.state === 'closed');
  assert.match(await made.onMain('greet.mjs'), /wave/);
  assert.deepEqual(outside.unanswered, [], 'every outside call was one we know');
});

/** The factory reads reviews every 10 seconds, so the comment takes a moment. */
async function commentAbout(comments: string[], words: string): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const found = comments.find((comment) => comment.includes(words));
    if (found) return found;
    await sleep(500);
  }
  return assert.fail('the factory never commented');
}
