import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import type { Answers } from './fake-github.ts';
import { connect, PULLS, pull } from './fake-github.ts';

test('a merge squashes the expected commit, and a 409 says the head moved', async (t) => {
  const answers: Answers = {
    [`GET ${PULLS}/7`]: [200, pull(7)],
    [`PUT ${PULLS}/7/merge`]: [409, { message: 'Head branch was modified.' }],
  };
  const { host, asked } = await connect(t, answers);
  await assert.rejects(host.merge(7, 'aaa111'), HeadMoved);
  assert.deepEqual(asked.at(-1)?.body, { sha: 'aaa111', merge_method: 'squash' });
});

test('a merge returns the new commit, and merging again returns the same one', async (t) => {
  const merged = pull(8, { state: 'closed', merged_at: '2026-12-26T10:00:00Z' });
  const { host, asked } = await connect(t, {
    [`GET ${PULLS}/7`]: [200, pull(7)],
    [`PUT ${PULLS}/7/merge`]: [200, { sha: 'ccc333', merged: true }],
    [`GET ${PULLS}/8`]: [200, { ...merged, merge_commit_sha: 'ccc333' }],
  });
  assert.equal(await host.merge(7, 'aaa111'), 'ccc333');
  assert.equal(await host.merge(8, 'aaa111'), 'ccc333');
  await assert.rejects(host.merge(8, 'other'), HeadMoved);
  assert.equal(asked.filter((a) => a.route.startsWith('PUT')).length, 1);
});
