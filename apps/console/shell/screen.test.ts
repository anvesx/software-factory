// Which views make up the page, and what the bar at the top says.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppState } from '../view.ts';
import { navHtml, screenHtml } from './screen.ts';

const views = {
  signIn: () => 'sign-in ',
  tickets: () => 'tickets ',
  runs: () => 'runs ',
  run: () => 'run ',
  decide: () => 'decide ',
};
const me = { email: 'a@factory.local', name: 'Ana <b>', role: 'approver' as const };
const state: AppState = {
  ...{ screen: 'runs', signInAs: [], me, allowed: [], tickets: [], runs: [] },
  ...{ selected: null, problem: null },
};
const words = (html: string) => html.replace(/<[^>]*>/g, ' ').match(/[a-z-]+/g) ?? [];

test('the page shows sign-in to nobody, and the run and its decision only when one is open', () => {
  assert.deepEqual(words(screenHtml({ ...state, me: null }, views)), ['sign-in']);
  assert.deepEqual(words(screenHtml({ ...state, screen: 'tickets' }, views)), ['tickets']);
  assert.deepEqual(words(screenHtml(state, views)), ['runs']);
  const open = { ...state, selected: { id: 'run-1' } as AppState['selected'] };
  assert.deepEqual(words(screenHtml(open, views)), ['runs', 'run', 'decide']);
});

test('the bar names the person and their role, and a name cannot become a tag', () => {
  const html = navHtml(state);
  assert.match(html, /Ana &lt;b&gt;/);
  assert.match(html, /approver/);
  assert.doesNotMatch(html, /Ana <b>/);
  assert.equal(navHtml({ ...state, me: null }), '');
});
