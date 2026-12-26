import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from './api.ts';
import { fakeWire, settled } from './fake-wire.ts';
import { answer, pageActions } from './other-actions.ts';
import { runActions } from './run-actions.ts';

test('approving names the exact plan and patch that were on screen', async () => {
  const { wire, sent, run } = fakeWire();
  runActions(wire).approve?.('');
  await settled();
  runActions(wire).github?.('');
  await settled();
  assert.deepEqual(sent, [
    { path: `/api/runs/${run.id}/approve-plan`, body: { value: 'plan-1' } },
    { path: `/api/runs/${run.id}/approve-merge`, body: { value: 'patch-1' } },
  ]);
});

test('a refusal is shown in the words of the server, and success is not', async () => {
  const { wire, toasts } = fakeWire(new Refusal(409, 'The plan changed'));
  runActions(wire).approve?.('');
  await settled();
  assert.deepEqual(toasts, ['The plan changed']);
});

test('a second click while the first is on its way sends nothing', async () => {
  const { wire, sent } = fakeWire();
  const { pause } = runActions(wire);
  pause?.('');
  pause?.('');
  await settled();
  assert.equal(sent.length, 1);
});

test('a session that ended goes back to sign-in', async () => {
  const { wire, S } = fakeWire(new Refusal(401, 'Sign in first'));
  runActions(wire).pause?.('');
  await settled();
  assert.deepEqual([S.auth, S.route], ['out', 'sign-in']);
});

test('typed words are an answer only when the factory asked', async () => {
  const { wire, sent, toasts, run } = fakeWire();
  await answer(wire, 'Use UTC');
  assert.equal(sent.length, 0);
  assert.match(toasts[0] ?? '', /cannot steer/);
  run.waitingFor = 'answer';
  await answer(wire, 'Use UTC');
  assert.deepEqual(sent, [{ path: `/api/runs/${run.id}/answer`, body: { text: 'Use UTC' } }]);
});

test('a refused answer goes back in the bar, unless something new was typed there', async () => {
  const { wire, bar, run, S } = fakeWire(new Refusal(409, 'Too late'));
  run.waitingFor = 'answer';
  await answer(wire, 'Use UTC');
  assert.deepEqual([bar.value, S.draft], ['Use UTC', 'Use UTC']);
  bar.value = 'Use local time';
  await answer(wire, 'Use UTC');
  assert.equal(bar.value, 'Use local time');
});

test('starting a ticket sends its id, and signing in names the person', async () => {
  const { wire, sent } = fakeWire();
  const visited: string[] = [];
  const actions = pageActions(wire, (url) => visited.push(url));
  actions.start?.('V1-900');
  actions.signin?.('a+b@factory.local');
  await settled();
  assert.deepEqual(sent, [{ path: '/api/runs', body: { value: 'V1-900' } }]);
  assert.deepEqual(visited, ['/auth/start?as=a%2Bb%40factory.local']);
});
