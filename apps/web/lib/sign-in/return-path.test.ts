/** Covers which address a person may come back to after signing in. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ownPath } from './return-path.ts';

test('a page of ours is kept with its search', () => {
  assert.equal(ownPath('/t/12?panel=plan'), '/t/12?panel=plan');
});

for (const bad of [
  '//evil.test',
  '/\\evil.test',
  '/\t/evil.test',
  '/\n/evil.test',
  '/t\\..\\x',
  'https://evil.test',
  'javascript:alert(1)',
  't/12',
  '',
  null,
]) {
  test(`${JSON.stringify(bad)} is not an address of ours`, () => assert.equal(ownPath(bad), null));
}

for (const loop of ['/', '/signin', '/signin?denied=expired', '/auth/start', '/api/session']) {
  test(`${loop} is no page to come back to`, () => assert.equal(ownPath(loop), null));
}

test('a page whose name only starts like sign-in is still a page', () => {
  assert.equal(ownPath('/signing/3'), '/signing/3');
});
