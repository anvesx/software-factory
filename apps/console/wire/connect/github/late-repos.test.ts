/** A reading that is overtaken while it waits for the repos. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { settled } from '../../fake-wire.ts';
import { connections, connectPage } from '../shared/fixtures.ts';

test('repos that come after a button was pressed draw nothing', async () => {
  const page = connectPage(connections({ canAddRepos: true }));
  const repos = Promise.withResolvers<void>();
  page.press('connections');
  page.slow.until = repos.promise;
  await settled();
  assert.deepEqual(page.asked, ['/api/connections', '/api/connections/github/repos']);
  page.slow.until = Promise.resolve();
  page.boxes['github-repo'] = { value: '7:42' };
  page.press('cgithub');
  await settled();
  const { times } = page.drawn;
  repos.resolve();
  await settled();
  assert.equal(page.drawn.times, times);
});
