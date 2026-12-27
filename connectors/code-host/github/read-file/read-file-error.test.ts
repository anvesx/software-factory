/** Reading files with errors, large content, and path edge cases. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GitHubFailed } from '../api.ts';
import { base64, ROOT, reader, TOKEN } from './read-file-rig.ts';

test('a file over 1 MB is read from its blob', async () => {
  const { read } = reader({
    [`${ROOT}/contents/pnpm-lock.yaml`]: { type: 'file', encoding: 'none', content: '', sha: 'c3' },
    [`${ROOT}/git/blobs/c3`]: {
      encoding: 'base64',
      content: base64('lockfileVersion: 9'),
      sha: 'c3',
    },
  });
  assert.equal(await read('pnpm-lock.yaml'), 'lockfileVersion: 9');
});

test('folders in a path stay folders, other characters are escaped', async () => {
  const file = { type: 'file', encoding: 'base64', content: base64('x'), sha: 'a1' };
  const { read } = reader({ [`${ROOT}/contents/tools/a%20b%3F.ts`]: file });
  assert.equal(await read('tools/a b?.ts'), 'x');
});

test('any other failure is an error that does not show the login', async () => {
  const { read } = reader({
    [`${ROOT}/contents/package.json`]: new Response(`no entry for ${TOKEN}`, { status: 403 }),
  });
  await assert.rejects(read('package.json'), (error) => {
    assert(error instanceof GitHubFailed);
    assert.equal(error.status, 403);
    assert.doesNotMatch(error.message, /ghs_/);
    return true;
  });
});

test('a missing blob is a failure, not a missing file', async () => {
  const { read } = reader({
    [`${ROOT}/contents/big.txt`]: { type: 'file', encoding: 'none', content: '', sha: 'gone' },
  });
  await assert.rejects(read('big.txt'), GitHubFailed);
});

test('an answer in a shape nobody knows is a failure', async () => {
  const { read } = reader({ [`${ROOT}/contents/package.json`]: { type: 'file', content: 5 } });
  await assert.rejects(read('package.json'), GitHubFailed);
});
