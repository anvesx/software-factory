import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspect } from 'node:util';
import { GitHubFailed } from './api.ts';
import { connect, PULLS, TOKEN } from './fake-github.ts';

function failedWith(status: number, token: string) {
  return (error: unknown) => {
    assert.ok(error instanceof GitHubFailed);
    assert.equal(error.status, status);
    assert.equal(error.path, `${PULLS}/7`);
    // Even the start of a token must not show.
    assert.ok(!inspect(error).includes(token.slice(0, 8)), 'the token is in the error');
    return true;
  };
}

test('any other failure throws GitHubFailed with no token in it', async (t) => {
  for (const [status, body] of [
    [500, { message: `boom for ${TOKEN}` }],
    [502, `<html>${TOKEN}</html>`],
    [503, `${'x'.repeat(290)}${TOKEN}`],
    [200, `not json ${TOKEN}`],
    [301, { message: 'Moved Permanently' }],
  ] as const) {
    const { host } = await connect(t, { [`GET ${PULLS}/7`]: [status, body] });
    await assert.rejects(host.getPullRequest(7), failedWith(status, TOKEN));
  }
});

test('a request that cannot be sent throws GitHubFailed with no token in it', async (t) => {
  const broken = 'ghs_two\nlines';
  const { host } = await connect(t, {}, broken);
  await assert.rejects(host.getPullRequest(7), failedWith(0, 'ghs_two'));
});
