/** The merge panel links a pull request only at a web or file address. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeGate } from './merge-gate.ts';
import { stateWith } from './sample-run.ts';

function panel(url: string): string {
  const state = stateWith({
    waitingFor: 'merge-approval',
    patchId: 'p1',
    pullRequest: { number: 7, url },
  });
  const run = state.selected;
  assert.ok(run);
  return mergeGate(state, run);
}

test('a pull request at a file address gives a link to that address', () => {
  const html = panel('file:///tmp/pulls/7.md');
  assert.match(html, /<a href="file:\/\/\/tmp\/pulls\/7\.md"[^>]*>Pull request #7<\/a>/);
});

test('a pull request at a javascript address shows plain text with no link and no address', () => {
  const html = panel('javascript:alert(1)');
  assert.ok(html.includes('<p>Pull request #7</p>'));
  assert.doesNotMatch(html, /<a /);
  assert.doesNotMatch(html, /javascript:/i);
});

test('a pull request at a web address gives a link with the address escaped', () => {
  const html = panel('https://git.example/pr/7?a=1&b=2');
  assert.ok(html.includes('href="https://git.example/pr/7?a=1&amp;b=2"'));
  assert.match(html, />Pull request #7<\/a>/);
});

test('mergeGate keeps its two arguments', () => {
  assert.equal(typeof mergeGate, 'function');
  assert.equal(mergeGate.length, 2);
});
