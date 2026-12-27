/** Facts and the honest functions. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Facts } from '../runs/facts.ts';
import { honest, honestAll } from './words.ts';

const facts: Facts = {
  ...{
    id: 'V1-900',
    failed: false,
    failedIds: [],
    pausedByFactory: false,
    steps: 1,
    files: ['a.ts', 'b.ts'],
    lines: 9,
  },
  changed: [],
  checks: [
    { name: 'types', passed: true },
    { name: '<b>lint</b>', passed: false },
  ],
  questionIds: ['V1-901'],
};

test('the plan card counts the real steps and files, and names no price', () => {
  const said = honest('<p>6 steps, 3 files, about $4.10, low risk. Agents are stopped</p>', facts);
  assert.equal(said, '<p>1 step, 2 files. Agents are stopped</p>');
});

test('the merge card lists the checks that ran, escaped, and says the merge happens here', () => {
  const card =
    '<p>All five proofs are on the pull request. The merge is approved in GitHub, not here.</p>' +
    '<ol class="steps"><li class="done">The preview is recorded</li></ol><b>Review in GitHub</b>';
  assert.equal(
    honest(card, facts),
    '<p>1 of 2 checks passed. Approving here merges it.</p><ol class="steps">' +
      '<li class="done">types</li><li class="">&lt;b&gt;lint&lt;/b&gt;</li></ol>' +
      '<b>Approve the merge</b>',
  );
});

test('a failed run is not called stopped by a person', () => {
  const row = (id: string) =>
    `<button type="button" class="lrow " data-do="sel:${id}">stopped</button>`;
  const some = { ...facts, failedIds: ['V1-901'] };
  assert.equal(
    honest(row('V1-901') + row('V1-902'), some),
    row('V1-901').replace('stopped', 'failed') + row('V1-902'),
  );
  assert.equal(honest('stopped by a person', { ...facts, failed: true }), 'the run failed');
});

test('a run the factory paused is not called paused by a person', () => {
  const label = 'paused by a person';
  assert.equal(honest(label, { ...facts, pausedByFactory: true }), 'paused by the factory');
  assert.equal(honest(label, facts), label);
});

test("a person's own words are left alone", () => {
  const title = '<h1>Refund $4.10 and wait 7 days</h1>';
  assert.equal(honest(title, facts), title);
});

test('a tile is fixed in every string and keeps its other values', () => {
  const tile = { status: 'watching, day 1 of 7', bars: [0.2, 1], now: 3, tone: null };
  assert.deepEqual(honestAll(tile, facts), {
    status: 'merged',
    bars: [0.2, 1],
    now: 3,
    tone: null,
  });
});
