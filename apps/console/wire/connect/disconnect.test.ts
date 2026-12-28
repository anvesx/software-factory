/** Disconnecting asks first. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../accounts/api.ts';
import { settled } from '../fake-wire.ts';
import { connections, connectPage, GITHUB, PULSE } from './shared/fixtures.ts';

test('disconnecting asks first, then drops the connection and reads again', async () => {
  const page = connectPage(connections({ pulse: PULSE, repos: [GITHUB] }));
  page.press('cdis', 'github');
  assert.deepEqual([page.state.asking, page.sent], ['github', []]);
  page.press('cdisno');
  assert.equal(page.state.asking, null);
  page.press('cdis', 'github');
  page.press('cdisyes', 'github');
  await settled();
  assert.deepEqual(page.sent, [{ path: '/api/connections/github/drop' }]);
  assert.equal(page.state.asking, null);
  assert.ok(page.asked.includes('/api/connections'));
});

test('a refused disconnect says why', async () => {
  const page = connectPage(connections(), new Refusal(409, 'A run is still going.'));
  page.press('cdisyes', 'pulse');
  await settled();
  assert.deepEqual([page.toasts.length, page.asked], [1, []]);
});
