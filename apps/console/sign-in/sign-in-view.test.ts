/** The ways into the console. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppState } from '../view.ts';
import { signInView } from './sign-in-view.ts';

const show = (signInAs: string[]) => {
  const state: AppState = {
    ...{ screen: 'runs', me: null, allowed: [], tickets: [], runs: [] },
    ...{ selected: null, problem: null, signInAs },
  };
  return signInView(state);
};

test('with no names the page offers Google', () => {
  const html = show([]);
  assert.match(html, /<button type="button"[^>]*data-do="sign-in">Sign in with Google<\/button>/);
  assert.equal(html.match(/<button/g)?.length, 1);
});

test('each name gets its own button, shown as text', () => {
  const html = show(['asha', '"><b>']);
  assert.match(html, /data-value="asha">Sign in as asha</);
  assert.equal(html.match(/<button/g)?.length, 2);
  assert.doesNotMatch(html, /<b>|Google/);
});
