/** What the panel does while an answer is on its way, comes too late, or never comes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../api.ts';
import { settled } from '../fake-wire.ts';
import { connections, connectPage } from './fixtures.ts';
import { connectPanel } from './panel.ts';
import { notConnectedYet } from './state.ts';

async function opened() {
  const page = connectPage();
  page.press('connections');
  await settled();
  return page;
}

test('an answer for a closed form does not land in the next one', async () => {
  const page = await opened();
  page.press('cform');
  page.boxes['pulse-token'] = { value: 't' };
  page.press('cprojects');
  page.press('ccancel');
  page.press('cform');
  await settled();
  assert.deepEqual([page.state.form?.token, page.state.form?.projects], ['', null]);
});

test('before the server answers, GitHub is not called disconnected', () => {
  assert.match(connectPanel('github', notConnectedYet()).body, /Reading/);
});

test('a failed read says why', async () => {
  const page = connectPage(connections(), undefined, new Refusal(500, 'Something went wrong.'));
  page.press('connections');
  await settled();
  assert.equal(page.toasts.length, 1);
});

test('a second click does not send twice', async () => {
  const page = await opened();
  page.press('ctest', 'pulse');
  page.press('ctest', 'pulse');
  await settled();
  assert.equal(page.sent.length, 1);
});
