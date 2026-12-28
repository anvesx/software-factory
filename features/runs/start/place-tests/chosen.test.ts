/** Proves a run gets the repo and branch its card names, or the only connected one. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import { SHOP, start } from './rig.ts';

test('the second repo is used with its own branch, whatever the letter case', async () => {
  for (const repository of ['acme/Till', 'ACME/till']) {
    assert.deepEqual(await start({ repository }).place, ['acme/Till', 2, 'release']);
  }
});

test('an only repo needs no line, and a branch line replaces its parent branch', async () => {
  const only = { repos: [SHOP] };
  assert.deepEqual(await start({}, only).place, ['acme/shop', 1, 'main']);
  assert.deepEqual(await start({ branch: 'dev' }, only).place, ['acme/shop', 1, 'dev']);
});

test('GitHub failing to answer is not a refusal', async () => {
  const branchExists = async () => {
    throw new Error('GitHub did not answer');
  };
  const { place } = start({ repository: 'acme/shop' }, { branchExists });
  await assert.rejects(
    place,
    (error: Error) => !(error instanceof BadRequest) && /did not answer/.test(error.message),
  );
});
