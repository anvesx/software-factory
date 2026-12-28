/** Proves a card that cannot be read is left out of the list, reported once, and still refused. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card, TOKEN } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';
import { BadCard } from './parse-card.ts';

const plain = { id: 'card-x', title: 'Buy milk', description: null };

test('unreadable cards are left out, reported once each, and refused by get', async (t) => {
  const { source, state, logged } = await connect(t, [
    card('A-1'),
    card('A-2', {}, plain),
    card('A-3'),
    card('A-3', {}, { id: 'other' }),
  ]);
  for (const _ of [1, 2]) {
    assert.deepEqual(
      (await source.list()).map(({ id }) => id),
      ['A-1'],
    );
    state.now += 5_000;
  }
  assert.equal(logged.length, 2);
  assert.match(logged.join('\n'), /Buy milk.*no description/);
  assert.match(logged.join('\n'), /A-3.*2 cards/);
  assert.ok(!logged.join('\n').includes(TOKEN));
  await assert.rejects(source.get('P-card-x'), BadCard);
  await assert.rejects(source.get('A-3'), /2 cards/);
});

for (const cards of [[], [card('A-1', { 'Kind of work': 'epic' })]]) {
  test(`a project with ${cards.length} cards, none readable, is warned about once`, async (t) => {
    const { source, logged, state } = await connect(t, cards);
    await source.list();
    state.now += 5_000;
    await source.list();
    const warnings = logged.filter((line) => /no readable card.*PULSE_PROJECT/.test(line));
    assert.equal(warnings.length, 1);
    assert.match(warnings[0] ?? '', /project-1/);
  });
}
