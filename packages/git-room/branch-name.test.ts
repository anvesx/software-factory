import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBranchName } from './branch-name.ts';

for (const name of ['main', 'dev', 'release/2.0', 'feature/V1-108', 'größe']) {
  test(`"${name}" can be a branch`, async () => {
    assert.equal(await isBranchName(name), true);
  });
}

const refused = [
  '',
  ' ',
  '-f',
  '--all',
  '../x',
  'a..b',
  'a b',
  'a/',
  '/a',
  'a.lock',
  'a@{1}',
  'a\nb',
];
for (const name of [...refused, 'a\0b', 'x'.repeat(5000)]) {
  test(`${JSON.stringify(name.slice(0, 20))} cannot be a branch`, async () => {
    assert.equal(await isBranchName(name), false);
  });
}
