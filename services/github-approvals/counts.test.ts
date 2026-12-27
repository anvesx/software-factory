/** Which approvals on GitHub count as the merge approval. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { rig as Rig } from './rig.ts';
import { rig } from './rig.ts';
import { review } from './rig-people.ts';

const approvals = async (it: Awaited<ReturnType<typeof Rig>>) =>
  (await it.evidence.all('merge-approval')).map((record) => record.payload);

test("an owner's approval of the checked commit moves the run on", async () => {
  const it = await rig();
  it.github.reviews = [review(1)];
  await it.later();
  assert.equal(await it.waits(), false);
  const approved = { runId: 'run-1', approver: 'olga@example.com', patchId: 'p1' };
  assert.deepEqual(await approvals(it), [approved]);
  const last = (await it.store.events('run-1')).at(-1);
  assert.deepEqual([last?.actor, last?.note], ['olga@example.com', 'Merge approved on GitHub']);
  assert.deepEqual([it.comments, it.logged], [[], []]);
  await it.later();
  assert.equal((await approvals(it)).length, 1);
});

for (const verdict of ['changes-requested', 'dismissed'] as const) {
  test(`an approval followed by ${verdict} does not count`, async () => {
    const it = await rig();
    it.github.reviews = [review(1), review(1, { verdict })];
    await it.later();
    assert.deepEqual([await it.waits(), it.comments], [true, []]);
  });

  test(`${verdict} followed by an approval counts`, async () => {
    const it = await rig();
    it.github.reviews = [review(1, { verdict }), review(1)];
    await it.later();
    assert.equal(await it.waits(), false);
  });
}

test("one person's refusal does not stop a second owner's approval", async () => {
  const it = await rig();
  it.github.reviews = [review(2), review(1)];
  await it.later();
  assert.equal(await it.waits(), false);
  assert.equal((await approvals(it))[0]?.approver, 'olga@example.com');
});

test('two owners approving at once is one approval', async () => {
  const it = await rig();
  it.github.reviews = [review(1), review(5)];
  await it.later();
  assert.equal((await approvals(it)).length, 1);
  assert.deepEqual(it.comments, []);
});

test('a closed pull request is left alone, and a merged one still counts', async () => {
  const it = await rig();
  it.github.reviews = [review(1)];
  it.pull.state = 'closed';
  await it.later();
  assert.deepEqual([await it.waits(), it.comments], [true, []]);
  it.pull.state = 'merged';
  await it.later();
  assert.equal(await it.waits(), false);
});
