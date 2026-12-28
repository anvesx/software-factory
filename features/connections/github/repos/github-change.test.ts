/** What happens to a GitHub choice when it is changed, dropped or tested. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConnectionBusy } from '#contracts/api/http.ts';
import { setup } from '../../test-rig/fixtures.ts';
import { APP, GRANT, link } from '../../test-rig/test-services.ts';

test('while any run is live GitHub cannot be disconnected', async () => {
  const { call, saved, live } = setup();
  saved.app = APP;
  saved.grants.set('ann', GRANT);
  saved.repos.set('ann', [link(1, 12, 'other')]);
  live.add('ann');
  await assert.rejects(call('POST /github/drop'), ConnectionBusy);
  assert.equal(saved.repos.get('ann')?.length, 1);
  live.clear();
  await call('POST /github/drop');
  assert.deepEqual([saved.repos.size, saved.grants.size], [0, 0]);
});
