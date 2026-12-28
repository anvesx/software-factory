/** Whether a branch exists, with a repo that is out of reach never read as "no such branch". */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { app, connected, link } from '../test-rig/fixtures.ts';

type Answers = { token?: number; branch: number; name?: string };

async function ask(t: TestContext, answers: Answers, branch: string) {
  const { account, asked } = await repoWith(t, answers);
  return { found: account.branchExists(app, link('site', 11), branch), asked };
}

function repoWith(t: TestContext, answers: Answers) {
  return connected(t, () => ({ method }) => {
    if (method === 'POST') {
      const json = { token: 'repo-token', expires_at: '2026-05-01T11:00:00Z' };
      return { status: answers.token ?? 201, json };
    }
    return { status: answers.branch, json: { name: answers.name } };
  });
}

test('a branch with a slash in its name is found with the token of that repo', async (t) => {
  const { found, asked } = await ask(t, { branch: 200, name: 'team/dev' }, 'team/dev');
  assert.equal(await found, true);
  assert.equal(asked[1]?.login, 'Bearer repo-token');
  assert.match(asked[1]?.path ?? '', /^\/repos\/ana\/site\/branches\/team(%2F|\/)dev$/);
});

test('a missing branch, or one GitHub renamed, does not exist', async (t) => {
  assert.equal(await (await ask(t, { branch: 404 }, 'gone')).found, false);
  assert.equal(await (await ask(t, { branch: 200, name: 'main' }, 'master')).found, false);
});

test('an outage, or a repo the App lost, is an error and not a missing branch', async (t) => {
  await assert.rejects((await ask(t, { branch: 502 }, 'dev')).found, /502/);
  await assert.rejects((await ask(t, { token: 404, branch: 200 }, 'dev')).found, /404/);
});
