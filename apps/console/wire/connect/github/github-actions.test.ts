/** Connecting GitHub, and what both services share: test and disconnect. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { settled } from '../../fake-wire.ts';
import { connections, connectPage, REPOS } from '../shared/fixtures.ts';

test('someone signed in at GitHub gets the repos to choose from', async () => {
  const page = connectPage(connections({ pickRepo: true }));
  page.press('connections');
  await settled();
  assert.deepEqual(page.asked, ['/api/connections', '/api/connections/github/repos']);
  assert.deepEqual(page.state.repos, REPOS);
});

test('nobody else asks for repos', async () => {
  const page = connectPage();
  page.press('connections');
  await settled();
  assert.deepEqual(page.asked, ['/api/connections']);
  assert.equal(page.state.repos, null);
});

test('choosing a repo sends its two numbers', async () => {
  const page = connectPage(connections({ pickRepo: true }));
  page.press('connections');
  await settled();
  page.boxes['github-repo'] = { value: '7:42' };
  page.press('cgithub');
  await settled();
  const body = { installationId: 7, repositoryId: 42 };
  assert.deepEqual(page.sent, [{ path: '/api/connections/github', body }]);
});

test('without a repo to choose, nothing is sent', async () => {
  const page = connectPage();
  page.press('cgithub');
  await settled();
  assert.deepEqual([page.sent, page.toasts.length], [[], 1]);
});

test('creating the GitHub App posts the form the server made', async () => {
  const page = connectPage();
  page.press('capp');
  await settled();
  assert.deepEqual(page.asked, ['/api/connections/github/app-form']);
  assert.deepEqual(page.forms, [{ action: 'https://github.com/x', manifest: '{}' }]);
});

for (const [service, ok] of [
  ['pulse', true],
  ['github', false],
] as const)
  test(`testing ${service} keeps the answer`, async () => {
    const page = connectPage();
    page.press('ctest', service);
    await settled();
    assert.deepEqual(page.sent, [{ path: `/api/connections/${service}/test` }]);
    assert.equal(page.state.tested[service]?.ok, ok);
  });
