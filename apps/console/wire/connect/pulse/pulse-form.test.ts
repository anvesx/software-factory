/** Closing the Pulse form, and choosing between addresses. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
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

test('closing the form throws the token away, also when an answer is still on its way', async () => {
  const page = await withToken();
  page.boxes['pulse-project'] = { value: 'p1' };
  page.press('cpeople');
  page.press('ccancel');
  await settled();
  assert.equal(page.state.form, null);
});

test('with several Pulse addresses, the picked one is used', async () => {
  const urls = [URL_ONE, 'https://uat.example.com'];
  const page = connectPage(connections({ pulseUrls: urls }));
  page.press('connections');
  await settled();
  page.press('cform');
  page.boxes['pulse-url'] = { value: 'https://uat.example.com' };
  page.boxes['pulse-token'] = { value: TOKEN };
  page.press('cprojects');
  await settled();
  assert.deepEqual(page.sent[0]?.body, { url: 'https://uat.example.com', token: TOKEN });
});
