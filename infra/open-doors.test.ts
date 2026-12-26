/** Nothing in `infra/` hands out a whole project or opens a door to the whole internet. */
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

// Joined from pieces so that a plain search of this folder finds nothing, this file included.
const FORBIDDEN = [['roles', 'owner'].join('/'), ['roles', 'editor'].join('/'), '0.0.0.0' + '/0'];

test('no file grants owner or editor, or opens to every address', () => {
  const files = globSync('**/*', {
    cwd: import.meta.dirname,
    withFileTypes: true,
    exclude: (entry) => entry.name === '.terraform',
  }).filter((entry) => entry.isFile());
  assert.ok(
    files.some((file) => file.name.endsWith('.tf')),
    'there are no Terraform files to search',
  );
  const found = files.flatMap((file) => {
    const text = readFileSync(path.join(file.parentPath, file.name), 'utf8');
    return FORBIDDEN.filter((word) => text.includes(word)).map((word) => `${file.name}: ${word}`);
  });
  assert.deepEqual(found, []);
});
