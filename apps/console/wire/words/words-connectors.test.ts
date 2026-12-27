/** Connectors screen tests for the honest function. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Facts } from '../runs/facts.ts';
import { honest } from './words.ts';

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
