import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lockProfile, UnsafePath } from './profile.ts';

const rules = { writable: ['/w'], readable: ['/p/runs/a'], privateDirs: ['/p'], doorPort: null };

test('a locked profile denies by default and allows no network', () => {
  const profile = lockProfile(rules);
  assert.match(profile, /\(deny default\)/);
  assert.doesNotMatch(profile, /network/);
});

test('a door profile allows only the door port and the name lookup socket', () => {
  const network = lockProfile({ ...rules, doorPort: 4100 }).match(/^.*network.*$/gm);
  assert.deepEqual(network, [
    '(allow network-outbound (remote tcp "localhost:4100"))',
    '(allow network-outbound (literal "/private/var/run/mDNSResponder"))',
  ]);
});

test('a private folder is denied before the folders inside it are allowed again', () => {
  const profile = lockProfile(rules);
  const denied = profile.indexOf('(deny file-read* (subpath "/p"))');
  assert.ok(denied > 0 && profile.indexOf('(allow file-read* (subpath "/p/runs/a"))') > denied);
});

test('a path with a quote or a backslash is refused', () => {
  for (const path of ['/a"b', '/a\\b']) {
    assert.throws(() => lockProfile({ ...rules, writable: [path] }), UnsafePath);
    assert.throws(() => lockProfile({ ...rules, privateDirs: [path] }), UnsafePath);
  }
});
