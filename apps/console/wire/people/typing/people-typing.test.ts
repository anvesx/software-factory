/** What stays and what is dropped when the people panel changes while someone is using it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../../accounts/api.ts';
import { settled } from '../../fake-wire.ts';
import { unguard } from '../../sign-in/guard.ts';
import { peoplePage } from '../fixtures.ts';

test('a refusal is shown in its own words and what was typed stays', async () => {
  const page = peoplePage(new Refusal(409, 'That person is already here.'));
  page.typed.value = 'ana@example.com';
  page.press('pinvite');
  await settled();
  assert.deepEqual(page.toasts.map(unguard), ['That person is already here.']);
  assert.equal(page.typed.value, 'ana@example.com');
});

test('typing is kept when another button draws the panel again', async () => {
  const page = peoplePage();
  page.typed.value = 'half@exa';
  page.press('person', 'u-ana');
  page.press('poff', 'u-ana');
  await settled();
  assert.equal(page.typed.value, 'half@exa');
});

test('a history that arrives after another person was picked is dropped', async () => {
  const page = peoplePage();
  page.press('person', 'u-ana');
  page.state.picked = 'u-bo';
  await settled();
  assert.equal(page.state.history, null);
});
