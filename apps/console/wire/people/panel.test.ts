/** What an admin sees in the people panel. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVENT, person } from './fixtures.ts';
import { peoplePanel } from './panel.ts';
import type { PeopleState } from './state.ts';
import { noPeopleYet } from './state.ts';

const draw = (people: ReturnType<typeof person>[], changes: Partial<PeopleState> = {}) =>
  peoplePanel({ ...noPeopleYet(), view: { people }, ...changes });

test('each person has a name, email, role, last sign-in and state', () => {
  const html = draw([person(), person({ id: 'u-bo', email: 'bo@example.com', name: null })]);
  for (const words of ['Ana Rao', 'ana@example.com', 'Approver', '24 Dec 2026', 'bo@example.com'])
    assert.ok(html.includes(words), words);
  assert.match(html, /<span class="rt">Approver<br>24 Dec 2026<\/span>/);
  assert.ok(!html.includes('null'));
  assert.match(html, /data-do="person:u-ana"/);
});

test('a person who never signed in, is switched off, or is you, says so', () => {
  const html = draw([person({ lastSignInAt: null, active: false, you: true })]);
  assert.match(html, /Never signed in/);
  assert.match(html, /Switched off/);
  assert.match(html, /<span class="pill ice">you<\/span>/);
});

test('people without a role come first, under their own heading', () => {
  const html = draw([person(), person({ id: 'u-new', email: 'new@example.com', role: null })]);
  const at = (words: string) => html.indexOf(words);
  assert.ok(at('Waiting for a role') >= 0);
  assert.ok(at('Waiting for a role') < at('new@example.com'));
  assert.ok(at('new@example.com') < at('ana@example.com'));
  assert.ok(!draw([person()]).includes('Waiting for a role'));
});

test('only the picked person has a role picker, a switch and a history', () => {
  const both = [person(), person({ id: 'u-bo', active: false })];
  assert.doesNotMatch(draw(both), /data-do="prole:/);
  const html = draw(both, { picked: 'u-ana', history: [EVENT] });
  for (const role of ['viewer', 'requester', 'approver', 'owner', 'admin'])
    assert.ok(html.includes(`data-do="prole:u-ana:${role}"`), role);
  assert.equal(html.match(/data-do="prole:[^"]*" aria-pressed="true"/g)?.length, 1);
  assert.match(html, /data-do="prole:u-ana:approver" aria-pressed="true"/);
  assert.match(html, /data-do="poff:u-ana"/);
  assert.ok(html.includes('role set to approver') && html.includes('boss@example.com'));
  assert.doesNotMatch(html, /prole:u-bo/);
  assert.match(draw(both, { picked: 'u-bo' }), /data-do="pon:u-bo"/);
});

test('the invitation keeps what was typed and the role that was chosen', () => {
  const html = draw([], { email: 'a"b@example.com', role: 'owner' });
  assert.match(html, /<input class="note" id="invite-email" type="email"[^>]*aria-label="[^"]+"/);
  assert.ok(html.includes('value="a&quot;b@example.com"'));
  assert.match(html, /data-do="pinvrole:owner" aria-pressed="true"/);
  assert.match(html, /data-do="pinvite"/);
});

test('text from the server is shown as text', () => {
  const bad = '"><img src=x onerror=1>';
  const people = [person({ id: bad, name: bad, email: bad })];
  const html = draw(people, { picked: bad, history: [{ at: EVENT.at, by: bad, note: bad }] });
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('"">'));
  assert.ok(html.includes('&lt;img src=x onerror=1&gt;'));
});

test('before the server answers it says it is reading', () => {
  assert.match(peoplePanel(noPeopleYet()), /Reading/);
});
