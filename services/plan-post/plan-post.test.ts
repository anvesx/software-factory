/** A plan that waits for a person is put on its ticket once, as a file. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rig } from './rig.ts';

test('puts a waiting plan on its ticket as a file', async () => {
  const { poster, posted, planned, store, run } = await rig();
  await planned('first plan');
  await poster.tick();
  assert.equal(posted.length, 1);
  assert.equal(posted[0]?.id, 'V1-900');
  assert.equal(posted[0]?.author, 'factory');
  assert.match(posted[0]?.text ?? '', /plan is ready.*approval.*V1-900-plan\.md/s);
  assert.equal(posted[0]?.file?.name, 'V1-900-plan.md');
  assert.match(posted[0]?.file?.text ?? '', /^# Plan for V1-900: .*first plan/s);
  assert.equal((await store.evidence(run).all('plan-posted')).length, 1);
});

test('says how many hidden tests there are and never shows them', async () => {
  const { poster, posted, planned } = await rig();
  await planned('first plan');
  await poster.tick();
  assert.match(posted[0]?.file?.text ?? '', /1 more test file stays hidden/);
  assert.doesNotMatch(posted[0]?.file?.text ?? '', /SECRET/);
});

test('puts the same plan there once, also after a restart', async () => {
  const { poster, again, posted, planned } = await rig();
  await planned('first plan');
  await poster.tick();
  await poster.tick();
  await again().tick();
  assert.equal(posted.length, 1);
});

test('puts a new plan there as well', async () => {
  const { poster, posted, planned } = await rig();
  await planned('first plan');
  await poster.tick();
  await planned('second plan');
  await poster.tick();
  assert.deepEqual(
    posted.map(({ file }) => /first plan|second plan/.exec(file?.text ?? '')?.[0]),
    ['first plan', 'second plan'],
  );
});

test('waits until the plan and its tests are there', async () => {
  const { poster, posted, logged } = await rig();
  await poster.tick();
  assert.deepEqual([posted, logged], [[], []]);
});

test('leaves a run alone that does not wait for this approval', async () => {
  const { poster, posted, planned } = await rig({ waitingFor: 'merge-approval' });
  await planned('first plan');
  await poster.tick();
  assert.equal(posted.length, 0);
});

test('links to the page where the plan can be read, discussed and approved', async () => {
  const { planned, poster, posted } = await rig();
  await planned('Say hello');
  await poster.tick();
  assert.match(posted[0]?.text ?? '', /http:\/\/factory\.test\/plan\.html\?run=run-1(\s|$)/);
  assert.equal(posted[0]?.file?.name, 'V1-900-plan.md');
});
