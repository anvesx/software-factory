/** Changing a connection that already exists. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { settled } from '../fake-wire.ts';
import { connectPanel } from './panel.ts';
import { connections, connectPage, GITHUB, PULSE, REPOS } from './shared/fixtures.ts';
import { notConnectedYet } from './shared/state.ts';

const OTHER_URL = 'https://uat.example.com';

async function opened(view = connections()) {
  const page = connectPage(view);
  page.press('connections');
  await settled();
  return page;
}

test('someone who is connected can open the form to change it', async () => {
  const page = await opened(connections({ pulse: PULSE }));
  page.press('cform');
  assert.match(connectPanel('pulse', page.state).body, /id="pulse-token"/);
  page.press('ccancel');
  assert.match(connectPanel('pulse', page.state).body, /Ana Rao/);
});

test('the picked address is used by every later step', async () => {
  const page = await opened(connections({ pulseUrls: [PULSE.url, OTHER_URL] }));
  page.press('cform');
  Object.assign(page.boxes, { 'pulse-url': { value: OTHER_URL }, 'pulse-token': { value: 't' } });
  page.press('cprojects');
  await settled();
  delete page.boxes['pulse-url'];
  page.boxes['pulse-project'] = { value: 'p1' };
  page.press('cpeople');
  await settled();
  assert.deepEqual(page.sent[1]?.body, { url: OTHER_URL, token: 't', projectId: 'p1' });
});

test('after choosing a repo the panel reads the connections again', async () => {
  const page = await opened(connections({ pickRepo: true }));
  page.boxes['github-repo'] = { value: '7:42' };
  page.press('cgithub');
  await settled();
  assert.equal(page.asked.filter((path) => path === '/api/connections').length, 2);
});

test('signing in again to change the repo shows the choice beside the current one', () => {
  const view = connections({ github: GITHUB, pickRepo: true });
  const { body } = connectPanel('github', { ...notConnectedYet(), view, repos: REPOS });
  assert.match(body, /Connection[\s\S]*acme\/shop[\s\S]*id="github-repo"/);
});
