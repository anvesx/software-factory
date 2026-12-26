import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunStatus } from '#contracts/api/console.ts';
import { run, state } from './fixtures.ts';
import { makeRunView, runView } from './run-view.ts';

const view = makeRunView(() => new Date('2026-01-01T10:05:00Z'));
const show = (over: Parameters<typeof run>[0], allowed = state().allowed) =>
  view(state({ allowed, selected: run(over) }));

test('a title with markup shows as text', () => {
  const html = show({ title: '<img src=x onerror=alert(1)>' });
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!html.includes('<img'));
});

test('a run at building shows earlier done, build active, later to do', () => {
  const tiles = [...show({}).matchAll(/class="tile (s-\w+)/g)].map((m) => m[1]);
  const later = Array<string>(5).fill('s-todo');
  assert.deepEqual(tiles, [...Array<string>(4).fill('s-done'), 's-active', ...later]);
});

test('each status shows its word', () => {
  const words: Record<RunStatus, string> = {
    working: 'Working',
    waiting: 'Waiting',
    paused: 'Paused',
    done: 'Done',
    failed: 'Failed',
    stopped: 'Stopped',
  };
  for (const [status, word] of Object.entries(words)) {
    const head = show({ status: status as RunStatus }).split('<div id="tiles">')[0];
    assert.ok(head?.includes(`>${word}<`), status);
  }
});

test('stop shows for an approver only, and never on a finished run', () => {
  const approver = ['view', 'pause', 'stop'] as const;
  assert.ok(!show({}).includes('data-do="stop"'));
  assert.ok(show({}, [...approver]).includes('data-do="stop" data-run="RUN-1"'));
  for (const status of ['done', 'failed', 'stopped'] as const) {
    const html = show({ status }, [...approver]);
    assert.ok(!/data-do="(stop|pause|resume)"/.test(html), status);
  }
});

test('pause and resume follow the run', () => {
  const paused = show({ status: 'paused', state: 'paused' }, ['pause']);
  assert.ok(paused.includes('data-do="resume"') && !paused.includes('data-do="pause"'));
  assert.ok(show({}, ['pause']).includes('data-do="pause"'));
  const asking = show({ status: 'waiting', state: 'needs-input' }, ['pause']);
  assert.ok(!asking.includes('data-do="pause"'));
});

test('no selected run gives an empty string', () => {
  assert.equal(view(state({ selected: null })), '');
  assert.equal(runView(state({ selected: null })), '');
});
