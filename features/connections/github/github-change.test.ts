/** What happens to a GitHub choice when it is changed, dropped or tested. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConnectionBusy } from '#contracts/api/http.ts';
import { setup } from '../test-rig/fixtures.ts';
import { APP, GRANT, link } from '../test-rig/test-services.ts';

const good = { installationId: 1, repositoryId: 11 };

test('while a run is live the repo cannot be changed or dropped', async () => {
  const { call, saved, live } = setup();
  saved.app = APP;
  saved.grants.set('ann', GRANT);
  saved.github.set('ann', link(1, 12, 'other'));
  live.add('ann');
  await assert.rejects(call('POST /github', { body: good }), ConnectionBusy);
  await assert.rejects(call('POST /github/drop'), ConnectionBusy);
  assert.equal(saved.github.get('ann')?.repo, 'other');
  live.clear();
  await call('POST /github/drop');
  assert.deepEqual([saved.github.size, saved.grants.size], [0, 0]);
});
