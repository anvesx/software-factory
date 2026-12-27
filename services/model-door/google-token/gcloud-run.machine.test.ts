/** The token helper starting a real program called gcloud. */
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { GoogleSignInNeeded, gcloudToken } from './gcloud-token.ts';

/** Makes `folder` the only place where programs are found, until the test ends. */
async function onlyPath(t: TestContext) {
  const folder = await mkdtemp(path.join(tmpdir(), 'gcloud-test-'));
  const before = process.env.PATH;
  process.env.PATH = folder;
  t.after(async () => {
    process.env.PATH = before;
    await rm(folder, { recursive: true, force: true });
  });
  return folder;
}

test('a warning from gcloud never becomes part of the token', async (t) => {
  const folder = await onlyPath(t);
  const script = '#!/bin/sh\necho "WARNING: old version" >&2\necho "ya29.token"\n';
  await writeFile(path.join(folder, 'gcloud'), script, { mode: 0o755 });
  assert.equal(await gcloudToken({})(), 'ya29.token');
});

test('a machine without gcloud says what to do and keeps running', async (t) => {
  await onlyPath(t);
  await assert.rejects(gcloudToken({})(), GoogleSignInNeeded);
});
