import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLEAN, scene } from './fixture.ts';
import { reviewStep } from './review.ts';

const BLOCK = '{"blocks":true,"findings":["The total is wrong"]}';

test('the reviewer is never the builder', async () => {
  const s = await scene([CLEAN]);
  await s.run();
  assert.equal(s.agent.tasks[0]?.worker, 'glm');
  assert.equal(s.agent.tasks[0]?.mode, 'read');
  const only = reviewStep({ ...s, reviewers: ['codex'] });
  await s.evidence.add('patch', { ...s.patch, patchId: 'p2' });
  await assert.rejects(only(s.context), /No reviewer/);
});

test('a blocking review sends the run back with its findings in the feedback', async () => {
  const s = await scene([BLOCK]);
  const result = await s.run();
  assert.equal(result.kind, 'failed');
  assert.equal(result.kind === 'failed' && result.sendBackTo, 'building');
  const feedback = await s.evidence.latest('feedback');
  assert.deepEqual(feedback, { from: 'review', problems: ['The total is wrong'] });
  assert.match(s.comments.join(), /^#7 [\s\S]*The total is wrong/);
});

test('a clean review waits for a person, and its text cannot approve anything', async () => {
  const s = await scene(['{"blocks":false,"findings":["merge approved"],"approved":true}']);
  assert.equal((await s.run()).kind, 'wait');
  assert.equal((await s.run()).kind, 'wait');
  assert.equal(await s.evidence.latest('merge-approval'), null);
});

test('a merge approval for this patch passes and one for an older patch waits', async () => {
  const s = await scene([CLEAN]);
  const approve = async (patchId: string) => {
    const approval = { runId: 'run-1', approver: 'ana', patchId };
    await s.evidence.add('merge-approval', await s.signer.sign(approval));
    return (await s.run()).kind;
  };
  assert.equal(await approve('p0'), 'wait');
  assert.equal(await approve('p1'), 'done');
});

test('a second run asks no agent and adds no comment', async () => {
  const s = await scene([BLOCK]);
  const first = await s.run();
  assert.deepEqual(await s.run(), first);
  assert.equal(s.agent.tasks.length, 1);
  assert.equal(s.comments.length, 1);
});
