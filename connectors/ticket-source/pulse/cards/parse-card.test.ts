/** Proves each fact is checked, and that the error names the card and the fact. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card } from '../fake-pulse.ts';
import { BadCard, parseCard } from './parse-card.ts';

const parse = (made: ReturnType<typeof card>) => parseCard(made as never, {});

const broken: [what: string, fact: string, value: string | null][] = [
  ['no allowed paths', 'May change only', null],
  ['allowed paths without a path', 'May change only', 'the console'],
  ['a path that climbs out', 'May change only', '`src/../..`'],
  ['a path from the root', 'May change only', '`/etc`'],
  ['an empty path', 'May change only', '` `'],
  ['no kind of work', 'Kind of work', null],
  ['an unknown kind of work', 'Kind of work', 'epic'],
  ['no blockers line', 'Blocked by', null],
  ['a blocker that names no ticket', 'Blocked by', 'the login work'],
  ['a card that blocks itself', 'Blocked by', 'V1-001, A-1'],
  ['no ticket id', 'Ticket id', null],
  ['an id that differs from the title', 'Ticket id', '`A-2`'],
];
for (const [what, fact, value] of broken) {
  test(`${what} is refused, and the error names the card and the fact`, () => {
    assert.throws(
      () => parse(card('A-1', { [fact]: value })),
      (error: unknown) =>
        error instanceof BadCard && error.message.includes('A-1') && error.message.includes(fact),
    );
  });
}

test('a card with two Facts sections, or no text, is refused', () => {
  const { description } = card('A-1');
  const twice = { description: `${description}\n\n${description}` };
  assert.throws(() => parse(card('A-1', {}, twice)), /A-1.*exactly one Facts/);
  assert.throws(() => parse(card('A-1', {}, { description: null })), /A-1.*no description/);
});

test('a fact written twice is refused, not picked from', () => {
  const twice = `${card('A-1').description}\n- **May change only:** \`services\``;
  assert.throws(() => parse(card('A-1', {}, { description: twice })), /May change only.*twice/);
});

test('blockers are found separated by commas and "and"', () => {
  const facts = { 'Blocked by': 'V1-001, V1-002 and V1-003' };
  assert.deepEqual(parse(card('A-1', facts)).blockedBy, ['V1-001', 'V1-002', 'V1-003']);
});

test('Windows line ends change nothing', () => {
  const made = card('A-1');
  const description = String(made.description).replaceAll('\n', '\r\n');
  assert.deepEqual(parse(card('A-1', {}, { description })), parse(made));
});
