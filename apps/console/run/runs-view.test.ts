import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run, state } from './fixtures.ts';
import { makeRunsView } from './runs-view.ts';

const view = makeRunsView(() => new Date('2026-01-01T10:05:00Z'));

test('each row carries ticket, title, stage, status, attempt and age', () => {
  const html = view(state({ runs: [run({ attempt: 2 })] }));
  for (const part of ['FAC-1', 'Fix login', 'Build', 'Working', 'try 2', '5 min ago']) {
    assert.ok(html.includes(part), part);
  }
  assert.ok(html.includes('data-do="open" data-run="RUN-1"'));
});

test('a run that waits for a person comes first', () => {
  const waiting = run({ id: 'RUN-2', status: 'waiting', waitingFor: 'plan-approval' });
  const html = view(state({ runs: [run(), waiting], selected: null }));
  assert.ok(html.indexOf('RUN-2') < html.indexOf('RUN-1'));
  assert.ok(html.includes('plan approval'));
});

test('a run waiting for a slot does not jump the queue', () => {
  const queued = run({ id: 'RUN-2', status: 'waiting', waitingFor: 'slot' });
  const html = view(state({ runs: [run(), queued], selected: null }));
  assert.ok(html.indexOf('RUN-1') < html.indexOf('RUN-2'));
});

test('an empty list says what to do', () => {
  assert.ok(view(state({ runs: [] })).includes('Start a ticket'));
});
