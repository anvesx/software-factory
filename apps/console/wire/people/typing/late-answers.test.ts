/** Two reads of the people list can answer in the wrong order; the newest question wins. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PeopleView } from '#contracts/api/people.ts';
import { fakeWire } from '../../fake-wire.ts';
import { peopleActions } from '../people-actions.ts';
import { noPeopleYet } from '../state.ts';

test('a slow older answer does not replace a newer people list', async () => {
  const { wire } = fakeWire();
  const waiting: ((view: PeopleView) => void)[] = [];
  Object.assign(wire.app, { $: () => null });
  Object.assign(wire.api, {
    get: () => new Promise<PeopleView>((answer) => waiting.push(answer)),
  });
  const state = noPeopleYet();
  let drawn = 0;
  const actions = peopleActions({ wire, state, redraw: () => drawn++ });
  const older = { people: [] } as unknown as PeopleView;
  const newer = { people: [] } as unknown as PeopleView;

  actions.people?.('');
  actions.people?.('');
  waiting[1]?.(newer);
  waiting[0]?.(older);
  await new Promise(setImmediate);

  assert.equal(state.view, newer);
  assert.equal(drawn, 1);
});
