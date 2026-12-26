/** The buttons in the people panel, and what each one asks of the server. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { settled } from '../fake-wire.ts';
import { EVENT, peoplePage } from './fixtures.ts';

test('opening the panel reads the people', async () => {
  const page = peoplePage();
  page.press('people');
  await settled();
  assert.deepEqual(page.asked, ['/api/people']);
  assert.equal(page.state.view?.people[0]?.email, 'ana@example.com');
  assert.ok(page.drawn.length > 0);
});

test('picking a person reads their history, picking again closes it', async () => {
  const page = peoplePage();
  page.press('person', 'u-ana');
  await settled();
  assert.deepEqual(page.asked, ['/api/people/u-ana/history']);
  assert.deepEqual([page.state.picked, page.state.history], ['u-ana', [EVENT]]);
  page.press('person', 'u-ana');
  await settled();
  assert.deepEqual([page.state.picked, page.asked.length], [null, 1]);
});

for (const [button, arg, body] of [
  ['prole', 'u-ana:owner', { role: 'owner' }],
  ['poff', 'u-ana', { active: false }],
  ['pon', 'u-ana', { active: true }],
] as const)
  test(`${button} sends the change, then reads the people and the history again`, async () => {
    const page = peoplePage();
    page.state.picked = 'u-ana';
    page.press(button, arg);
    await settled();
    assert.deepEqual(page.sent, [{ path: '/api/people/u-ana', body }]);
    assert.deepEqual(page.asked.toSorted(), ['/api/people', '/api/people/u-ana/history']);
    assert.equal(page.toasts.length, 1);
  });

test('inviting sends the email and the role, then empties the box', async () => {
  const page = peoplePage();
  page.typed.value = ' new@example.com ';
  page.press('pinvrole', 'approver');
  assert.equal(page.typed.value, ' new@example.com ', 'choosing a role keeps the email');
  page.press('pinvite');
  await settled();
  const body = { email: 'new@example.com', role: 'approver' };
  assert.deepEqual(page.sent, [{ path: '/api/people', body }]);
  assert.deepEqual([page.typed.value, page.asked], ['', ['/api/people']]);
});

test('an empty email is not sent', async () => {
  const page = peoplePage();
  page.press('pinvite');
  await settled();
  assert.deepEqual([page.sent.length, page.toasts.length], [0, 1]);
});
