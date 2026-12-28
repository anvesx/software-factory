/** What the panel does while an answer is on its way, comes too late, or never comes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../../accounts/api.ts';
import { settled } from '../../fake-wire.ts';
import { connectPanel } from '../panel.ts';
import { connections, connectPage } from '../shared/fixtures.ts';
import { notConnectedYet } from '../shared/state.ts';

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

/** The repo picker is open, and a second reading is still on its way. */
async function readingAgain() {
  const page = connectPage(connections({ canAddRepos: true }));
  page.press('connections');
  await settled();
  page.asked.length = 0;
  const answer = Promise.withResolvers<void>();
  page.slow.until = answer.promise;
  page.press('connections');
  page.boxes['github-repo'] = { value: '7:42' };
  page.press('cgithub');
  page.slow.until = Promise.resolve();
  await settled();
  return { page, answer };
}

test('a reading overtaken by a button asks for no repos and draws nothing', async () => {
  const { page, answer } = await readingAgain();
  const read = ['/api/connections', '/api/connections', '/api/connections/github/repos'];
  assert.deepEqual(page.asked, read);
  const { times } = page.drawn;
  answer.resolve();
  await settled();
  assert.deepEqual([page.asked, page.drawn.times], [read, times]);
});

test('a reading overtaken by a button fails in silence', async () => {
  const { page, answer } = await readingAgain();
  answer.reject(new Refusal(500, 'Something went wrong.'));
  await settled();
  assert.equal(page.toasts.length, 0);
});
