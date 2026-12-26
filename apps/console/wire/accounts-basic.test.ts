/** Tests for tracker, code host, and role panels in the accounts view */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PULSE, page, settled } from './accounts-rig.ts';

test('the tracker is Pulse and the code host is GitHub; other systems keep their own panel', async () => {
  const { panel } = await page('requester');
  assert.equal(panel('conn', 'tracker')?.tag, 'Pulse');
  assert.equal(panel('conn', 'code')?.tag, 'GitHub');
  assert.equal(panel('conn', 'chat')?.title, "the design's system chat");
  assert.equal(panel('run', 'r1')?.title, "the design's run r1");
});

test('the sign-in panel says who is signed in, without made-up traffic', async () => {
  const { panel } = await page('requester');
  const shown = panel('conn', 'signin');
  assert.equal(shown?.title, 'Sign-in');
  assert.match(shown?.body ?? '', /ana@example\.com.*requester/s);
  assert.doesNotMatch(shown?.body ?? '', /events|%/);
});

test('the two tiles say what is really connected', async () => {
  const { conns } = await page('requester', { pulse: PULSE });
  const [tracker, code, chat] = conns;
  assert.deepEqual([tracker?.product, tracker?.status, tracker?.note], ['Pulse', 'ok', null]);
  assert.deepEqual([code?.product, code?.status, code?.rate], ['GitHub', 'off', 0]);
  assert.equal(chat?.status, 'warn', 'a system the factory does not connect is left alone');
});

test('buttons for Pulse and GitHub reach the server; the same buttons elsewhere stay as they were', async () => {
  const { app, sent, pressed } = await page('requester', { pulse: PULSE });
  app.DO.ctest?.('pulse');
  await settled();
  app.DO.ctest?.('chat');
  app.DO.cdisno?.('chat');
  assert.deepEqual(
    sent.map((one: { path: string }) => one.path),
    ['/api/connections/pulse/test'],
  );
  assert.deepEqual(pressed, ['ctest chat', 'cdisno chat']);
});

test('"Keep it" closes our own question and does not reach the design', async () => {
  const { app, panel, pressed } = await page('requester', { pulse: PULSE });
  app.DO.cdis?.('pulse');
  assert.match(panel('conn', 'tracker')?.body ?? '', /Disconnect Pulse\?/);
  app.DO.cdisno?.('');
  assert.doesNotMatch(panel('conn', 'tracker')?.body ?? '', /Disconnect Pulse\?/);
  assert.deepEqual(pressed, []);
});
