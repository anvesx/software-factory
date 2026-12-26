import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunSummary } from '#contracts/api/console.ts';
import { runsInOrder } from './order.ts';
import { at, summary } from './sample.ts';

const run = (id: string, minute: number, status: RunSummary['status'] = 'working') =>
  summary({ id, status, updatedAt: at(minute) });
const ids = (runs: RunSummary[]) => runs.map((one) => one.id);

test('the run that changed last comes first', () => {
  assert.deepEqual(ids(runsInOrder([run('old', 0), run('new', 60)])), ['new', 'old']);
});

test('runs that wait for a person come before newer runs, newest first in both groups', () => {
  const runs = [
    run('done', 50, 'done'),
    run('asks-early', 1, 'waiting'),
    run('works', 59),
    run('paused', 55, 'paused'),
    run('asks-late', 2, 'waiting'),
  ];
  assert.deepEqual(ids(runsInOrder(runs)), ['asks-late', 'asks-early', 'works', 'paused', 'done']);
});

test('runs that changed at the same time keep the order they came in', () => {
  const runs = [run('b', 5), run('c', 5), run('a', 5)];
  assert.deepEqual(ids(runsInOrder(runs)), ['b', 'c', 'a']);
});

test('the list that was passed in is not changed', () => {
  const runs = [run('old', 0), run('new', 9)];
  runsInOrder(runs);
  assert.deepEqual(ids(runs), ['old', 'new']);
});
