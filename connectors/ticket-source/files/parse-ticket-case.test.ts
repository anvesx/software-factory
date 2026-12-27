import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadTicket, parseTicket } from './parse-ticket.ts';

test('Ticket T-1 with blockedBy: t-1: refused, "blocks itself"', () => {
  const text = `# T-1 Fix the thing
type: bug-fix
requester: ana@factory.local
status: ready
blockedBy: t-1
paths: src/a.ts

## Why

Because.
`;
  assert.throws(
    () => parseTicket('tickets/T-1.md', text),
    (error: unknown) => error instanceof BadTicket && error.reason === 'blocks itself',
  );
});

test('Ticket T-1 with blockedBy: T-2, t-1: refused, "blocks itself"', () => {
  const text = `# T-1 Fix the thing
type: bug-fix
requester: ana@factory.local
status: ready
blockedBy: T-2, t-1
paths: src/a.ts

## Why

Because.
`;
  assert.throws(
    () => parseTicket('tickets/T-1.md', text),
    (error: unknown) => error instanceof BadTicket && error.reason === 'blocks itself',
  );
});

test('Ticket T-1 with blockedBy: t-10: accepted, and the list is t-10', () => {
  const text = `# T-1 Fix the thing
type: bug-fix
requester: ana@factory.local
status: ready
blockedBy: t-10
paths: src/a.ts

## Why

Because.
`;
  let blockedBy: string[] = [];
  assert.doesNotThrow(() => {
    blockedBy = parseTicket('tickets/T-1.md', text).blockedBy;
  });
  assert.deepEqual(blockedBy, ['t-10']);
});
