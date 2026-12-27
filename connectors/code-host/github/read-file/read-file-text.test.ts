/** Reading files from GitHub that return text content. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { base64, ROOT, reader, TOKEN } from './read-file-rig.ts';

test('a file comes back as its text', async () => {
  // GitHub breaks base64 into lines.
  const content = base64('{"name":"café"}').replace(/(.{8})/g, '$1\n');
  const file = { type: 'file', encoding: 'base64', content, sha: 'a1' };
  const { read, logins } = reader({ [`${ROOT}/contents/package.json`]: file });
  assert.equal(await read('package.json'), '{"name":"café"}');
  assert.deepEqual(logins, [`Bearer ${TOKEN}`]);
});

test('an empty file is empty text, not a missing file', async () => {
  const file = { type: 'file', encoding: 'base64', content: '', sha: 'a1' };
  const { read } = reader({ [`${ROOT}/contents/.npmrc`]: file });
  assert.equal(await read('.npmrc'), '');
});

test('a file that is not there is null', async () => {
  assert.equal(await reader({}).read('factory.json'), null);
});

test('a folder or a link to another repo is null', async () => {
  const { read } = reader({
    [`${ROOT}/contents/tools`]: [{ type: 'file', name: 'gate.ts' }],
    [`${ROOT}/contents/vendor`]: { type: 'submodule', sha: 'b2' },
  });
  assert.equal(await read('tools'), null);
  assert.equal(await read('vendor'), null);
});
