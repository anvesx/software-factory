/** Connecting Pulse: a token, then a project, then a person. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../../accounts/api.ts';
import { settled } from '../../fake-wire.ts';
import { connections, connectPage, URL_ONE } from '../shared/fixtures.ts';

const TOKEN = 'secret-token';

async function withToken(page = connectPage()) {
  page.press('connections');
  await settled();
  page.press('cform');
  page.boxes['pulse-token'] = { value: ` ${TOKEN} ` };
  page.press('cprojects');
  await settled();
  return page;
}

test('the token is sent once it is typed, and its box is emptied', async () => {
  const page = await withToken();
  assert.deepEqual(page.sent, [
    { path: '/api/connections/pulse/projects', body: { url: URL_ONE, token: TOKEN } },
  ]);
  assert.equal(page.boxes['pulse-token']?.value, '');
  assert.deepEqual(page.state.form?.projects, [{ id: 'p1', name: 'Factory' }]);
});

test('choosing a project reads its people, choosing a person connects', async () => {
  const page = await withToken();
  page.boxes['pulse-project'] = { value: 'p1' };
  page.press('cpeople');
  await settled();
  assert.deepEqual(page.sent[1], {
    path: '/api/connections/pulse/people',
    body: { url: URL_ONE, token: TOKEN, projectId: 'p1' },
  });
  page.boxes['pulse-person'] = { value: 'u1' };
  page.press('cpulse');
  await settled();
  assert.deepEqual(page.sent[2], {
    path: '/api/connections/pulse',
    body: { url: URL_ONE, token: TOKEN, projectId: 'p1', personId: 'u1' },
  });
  assert.equal(page.state.form, null);
  assert.equal(page.asked.filter((path) => path === '/api/connections').length, 2);
});

test('an empty token is not sent', async () => {
  const page = connectPage();
  page.press('connections');
  await settled();
  page.press('cform');
  page.boxes['pulse-token'] = { value: '  ' };
  page.press('cprojects');
  await settled();
  assert.deepEqual(page.sent, []);
  assert.equal(page.toasts.length, 1);
});

test('a refused token says why and leaves the form open for another try', async () => {
  const refusal = new Refusal(400, 'Pulse did not accept the token.');
  const page = await withToken(connectPage(connections(), refusal));
  assert.equal(page.toasts.length, 1);
  assert.deepEqual([page.state.form?.token, page.state.form?.projects], ['', null]);
  assert.equal(page.boxes['pulse-token']?.value, '');
});
