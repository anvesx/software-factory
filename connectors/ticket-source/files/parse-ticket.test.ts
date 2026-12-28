/** Proves that a ticket blocking itself is refused. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadTicket } from './bad-ticket.ts';
import { parseTicket } from './parse-ticket.ts';

test('a ticket that blocks itself is refused', () => {
  const text = `# T-1 Fix the thing
type: bug-fix
requester: ana@factory.local
status: ready
blockedBy: T-1
paths: src/a.ts

## Why

Because.
`;
  assert.throws(
    () => parseTicket('tickets/T-1.md', text),
    (error: unknown) => error instanceof BadTicket && error.reason === 'blocks itself',
  );
});

test('a ticket that blocks itself among others is refused', () => {
  const text = `# T-1 Fix the thing
type: bug-fix
requester: ana@factory.local
status: ready
blockedBy: T-2, T-1
paths: src/a.ts

## Why

Because.
`;
  assert.throws(
    () => parseTicket('tickets/T-1.md', text),
    (error: unknown) => error instanceof BadTicket && error.reason === 'blocks itself',
  );
});

test('a ticket blocked by a different id that shares a prefix is parsed normally', () => {
  const text = `# T-1 Fix the thing
type: bug-fix
requester: ana@factory.local
status: ready
blockedBy: T-10
paths: src/a.ts

## Why

Because.
`;
  const ticket = parseTicket('tickets/T-1.md', text);
  assert.equal(ticket.id, 'T-1');
  assert.deepEqual(ticket.blockedBy, ['T-10']);
});

test('file ticket reads optional target', () => {
  const text =
    '# T-1 Fix\ntype: bug-fix\nrequester: a@b.c\nstatus: ready\nblockedBy:\npaths: src\nrepository: o/r\nbranch: b\n\n## Why\nx';
  assert.deepEqual(parseTicket('tickets/T-1.md', text).target, { repository: 'o/r', branch: 'b' });
});
