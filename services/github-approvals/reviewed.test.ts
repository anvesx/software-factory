/** Cases an independent reviewer added: order of verdicts, two owners, a merged pull request, private emails. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rig } from './rig.ts';
import { review } from './rig-people.ts';

test('an owner still counts after the requester was refused', async () => {
  const it = await rig();
  it.github.reviews = [review(2)];
  await it.later();
  assert.equal(await it.waits(), true);
  it.github.reviews = [review(2), review(1)];
  await it.later();
  assert.equal(await it.waits(), false);
  const approvals = await it.evidence.all('merge-approval');
  assert.deepEqual(
    approvals.map((one) => one.payload.approver),
    ['olga@example.com'],
  );
});

test('an approval given again after a dismissal and a change request counts', async () => {
  const it = await rig();
  it.github.reviews = [
    review(1),
    review(1, { verdict: 'dismissed' }),
    review(1, { verdict: 'changes-requested' }),
    review(1),
  ];
  await it.later();
  assert.equal(await it.waits(), false);
});

test('two owners approving the same commit give one approval', async () => {
  const it = await rig();
  it.github.reviews = [review(1), review(5)];
  await it.later();
  assert.equal((await it.evidence.all('merge-approval')).length, 1);
  assert.deepEqual(it.comments, []);
});

test('a refusal on GitHub names the account and never the email address', async () => {
  const it = await rig();
  it.github.reviews = [review(3)];
  await it.later();
  assert.match(it.comments[0] ?? '', /gh-3/);
  assert.doesNotMatch(it.comments[0] ?? '', /@example\.com/);
});
