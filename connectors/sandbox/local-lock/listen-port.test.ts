/** The one extra port a locked command may use to talk to itself, as text in the lock's profile. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lockProfile } from './profile.ts';

const rules = { writable: ['/w'], readable: ['/r'], privateDirs: ['/p'], doorPort: 4100 };

test('a listen port adds exactly two rules at the end', () => {
  const extra = lockProfile({ ...rules, listenPort: 4390 }).slice(lockProfile(rules).length);
  assert.equal(
    extra,
    [
      '',
      '(allow network-inbound (local tcp "localhost:4390"))',
      '(allow network-outbound (remote tcp "localhost:4390"))',
    ].join('\n'),
  );
});

test('without a listen port no command may take calls', () => {
  assert.doesNotMatch(lockProfile(rules), /inbound/);
  assert.equal(lockProfile({ ...rules, listenPort: undefined }), lockProfile(rules));
});

test('the lowest and highest allowed ports pass, and anything else is refused', () => {
  for (const port of [1024, 65_535]) {
    assert.match(lockProfile({ ...rules, listenPort: port }), new RegExp(`localhost:${port}`));
  }
  for (const port of [0, 80, 1023, 65_536, -1, 4390.5, Number.NaN]) {
    assert.throws(() => lockProfile({ ...rules, listenPort: port }), /port/i, String(port));
  }
});

test('a door port outside the allowed range is refused too', () => {
  for (const port of [0, 80, 1023, 65_536, -1, 4390.5, Number.NaN]) {
    assert.throws(() => lockProfile({ ...rules, doorPort: port }), /port/i, String(port));
  }
});
