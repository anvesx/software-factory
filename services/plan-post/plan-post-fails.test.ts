/** A ticket system that fails or is slow never harms the run, and the factory tries again. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rig } from './rig.ts';

test('logs a failure, leaves the run as it is and tries again after a minute', async () => {
  const { poster, posted, planned, broken, logged, clock, store } = await rig();
  await planned('first plan');
  const before = await store.get('run-1');
  broken.why = 'Pulse is down';
  await poster.tick();
  assert.equal(logged.length, 1);
  assert.match(logged[0] ?? '', /V1-900.*Pulse is down/);
  assert.deepEqual(await store.get('run-1'), before);
  broken.why = '';
  clock.now += 59_999;
  await poster.tick();
  assert.equal(posted.length, 0);
  clock.now += 1;
  await poster.tick();
  assert.equal(posted.length, 1);
});

test('one run that fails does not hold up another', async () => {
  const { poster, posted, planned, broken, add } = await rig();
  await planned('first plan');
  const other = await add('run-2', 'V1-901');
  await planned('other plan', other);
  broken.why = 'No such card';
  broken.only = 'V1-900';
  await poster.tick();
  assert.deepEqual(
    posted.map(({ id }) => id),
    ['V1-901'],
  );
});

test('a second look while the first still runs posts nothing twice', async () => {
  const { poster, posted, planned } = await rig();
  await planned('first plan');
  await Promise.all([poster.tick(), poster.tick()]);
  assert.equal(posted.length, 1);
});

test('a store that fails is logged and never thrown', async () => {
  const { poster, store, logged } = await rig();
  store.list = async () => {
    throw new Error('no database');
  };
  await poster.tick();
  assert.match(logged[0] ?? '', /no database/);
});

test('evidence that cannot be read is logged and does not hold up another run', async () => {
  const { poster, posted, planned, add, store, logged } = await rig();
  await planned('first plan');
  const other = await add('run-2', 'V1-901');
  await planned('other plan', other);
  const evidence = store.evidence.bind(store);
  store.evidence = (run) => {
    if (run.id === 'run-1') throw new Error('torn page');
    return evidence(run);
  };
  await poster.tick();
  assert.match(logged[0] ?? '', /V1-900.*torn page/);
  assert.deepEqual(
    posted.map(({ id }) => id),
    ['V1-901'],
  );
});
