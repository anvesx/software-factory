/** Proves no line of the Facts section is lost, and that a hostile one cannot stall the server. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card } from '../fake-pulse.ts';
import { BadCard, parseCard } from './parse-card.ts';

const parse = (description: string) =>
  parseCard({ ...card('A-1'), description } as never, { 'user-ana': 'ana@factory.local' });
const facts = (blocked: string, paths = '`src`') =>
  `## Facts\n\n- **Ticket id:** \`A-1\`\n- **Kind of work:** bug-fix\n- **Blocked by:** ${blocked}\n- **May change only:** ${paths}`;

test('a blocker or an exception under another label is never ignored', () => {
  for (const line of [
    '- **Also blocked by**: A-2',
    '- **Blocked by (more):** A-2',
    '- **Blocked  by:** A-2',
    '- **Except:** `src/secret`',
    '\n## Blocked by\nA-2',
    '### Except\n`src/secret`',
    '- **Commit on main:** `abc1234`\n- **Except:** `src/secret`',
  ]) {
    assert.throws(() => parse(facts(`nothing\n${line}`)), BadCard, line);
    assert.throws(() => parse(`${facts('nothing')}\n${line}`), BadCard, line);
  }
});

test('facts written for people are allowed anywhere in the list', () => {
  const people = '- **Repository:** `shop`\n- **Commit on main:** `abc1234`';
  assert.deepEqual(parse(`${facts(`A-2\n${people}`)}\n- **Blocks:** A-9`).blockedBy, ['A-2']);
});

test('a very long line is read at once', () => {
  const gap = ' '.repeat(50_000);
  const long = 'a'.repeat(50_000);
  const started = performance.now();
  for (const value of [
    `-${gap}x`,
    `A-2${gap}x`,
    `A-2 T${',a '.repeat(20_000)}(`,
    long,
    `\`${long}`,
  ]) {
    assert.throws(() => parse(`${facts(value)}\n-${gap}x`), BadCard);
    assert.throws(() => parse(facts('nothing', value)), BadCard);
  }
  assert.ok(performance.now() - started < 1_000);
});

test('a card with a status we do not know is refused alone', () => {
  const odd = { ...card('A-1'), status: 'CANCELLED' };
  assert.throws(() => parseCard(odd as never, {}), /Bad Pulse card "A-1 .*CANCELLED/);
  const nobody = { ...card('A-1'), creator: {} };
  assert.equal(parseCard(nobody as never, {}).requester, 'an unknown Pulse user');
});
