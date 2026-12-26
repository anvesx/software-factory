import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Facts } from './facts.ts';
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

test('a question from the factory is not announced as a pull request', () => {
  const toast = (id: string) =>
    `${id}: pull request #not opened is ready for a code owner in GitHub.`;
  assert.equal(honest(toast('V1-901'), facts), 'V1-901 has a question for you.');
  assert.equal(honest(toast('V1-902'), facts), 'V1-902 is waiting.');
});

test('systems the server does not report on are not called disconnected', () => {
  const said = (words: string) => honest(words, facts, 'connectors');
  assert.equal(said('Chat, Slack: not connected'), 'Chat, Slack: not reported');
  assert.equal(said('Models, Gemini: not connected'), 'Models, Gemini: not reported');
  assert.equal(honest('Secrets: no access', facts, 'access'), 'Secrets: not reported');
});

test('the three systems the server does report on keep their real state', () => {
  const said = (words: string) => honest(words, facts, 'connectors');
  assert.equal(said('Tracker, Pulse: not connected'), 'Tracker, Pulse: not connected');
  assert.equal(said('Code host, GitHub: not connected'), 'Code host, GitHub: not connected');
  assert.equal(said('blocks the factory'), 'blocks the factory');
  assert.equal(
    said(
      '<p class="sub">1 of 7 connected. The factory cannot take tickets yet: connect tracker.</p>',
    ),
    '<p class="sub">The factory cannot take tickets yet: connect tracker.</p>',
  );
  assert.equal(
    said(
      '<p class="sub">3 of 7 connected. All are up. Chat is off, so questions go to the ticket.</p>',
    ),
    '<p class="sub">All are up.</p>',
  );
  assert.equal(said('3 of 7 systems · 0 events an hour'), '3 of 3 systems connected');
});

test('the Connectors screen shows no made-up events, jobs or dead buttons', () => {
  const said = (words: string) => honest(words, facts, 'connectors');
  const button = (id: string) =>
    `<h1>Connectors</h1><button class="btn" data-do="tile:${id}"><i></i>Connect it</button></div>`;
  assert.equal(said(button('chat')), '<h1>Connectors</h1></div>');
  assert.equal(said(button('tracker')), button('tracker'));
  assert.equal(said('<div class="cx-stream stack" role="log"></div><b>1</b>'), '<b>1</b>');
  assert.equal(said('Reads tickets with the factory label'), 'Reads the cards assigned to you');
  const bars = '<i class="bar"></i><span class="lab">Bars = events in the last hour</span></div>';
  assert.equal(said(bars), '</div>');
  assert.equal(said('Posts status and questions on tickets'), 'Starts a run for each new card');
});
