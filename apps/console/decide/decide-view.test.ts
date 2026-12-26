/** What a person sees when a run waits for them, and when they may act on it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decideView } from './decide-view.ts';
import { stateWith } from './sample-run.ts';

const me = (email: string) => ({ me: { email, name: 'A', role: 'owner' as const } });

test('the approve button carries the exact plan hash, and there is none without a hash', () => {
  assert.match(decideView(stateWith({})), /data-do="approve-plan"[^>]*data-value="hash-abc"/);
  const html = decideView(stateWith({ planHash: null }));
  assert.doesNotMatch(html, /<button/);
  assert.match(html, /Add a search box/);
});

test('the requester sees no approve button, also with other letter case', () => {
  const html = decideView(stateWith({}, me('ASHA@x.example')));
  assert.doesNotMatch(html, /data-do="approve-plan"/);
  assert.match(html, /Someone else must approve this/);
  const merge = stateWith({ waitingFor: 'merge-approval', patchId: 'p1' }, me('Asha@X.example'));
  assert.doesNotMatch(decideView(merge), /data-do="approve-merge"/);
});

test('a viewer sees the plan and no buttons', () => {
  const html = decideView(stateWith({}, { allowed: ['view'] }));
  assert.match(html, /Add a search box[\s\S]*Write it[\s\S]*src\/search/);
  assert.doesNotMatch(html, /<button|<textarea/);
});

test('test content with closing tags shows as text, and hidden tests are marked', () => {
  const content = '</pre><script>alert(1)</script>';
  const tests = [{ path: 'a.test.ts', content, set: 'hidden' as const }];
  const html = decideView(stateWith({ tests }));
  assert.ok(html.includes('&lt;/pre&gt;&lt;script&gt;'));
  assert.doesNotMatch(html, /<script/);
  assert.match(html, /a\.test\.ts[\s\S]*the builder never sees this/);
});

test('the merge gate shows checks, findings and the pull request before approval', () => {
  const html = decideView(
    stateWith({
      ...{ waitingFor: 'merge-approval', patchId: 'patch-9', findings: ['Slow loop'] },
      checks: [{ name: 'lint', passed: false, detail: 'two errors' }],
      pullRequest: { number: 7, url: 'https://git.example/pr/7' },
    }),
  );
  assert.match(
    html,
    /lint[\s\S]*two errors[\s\S]*Slow loop[\s\S]*href="https:\/\/git\.example\/pr\/7"/,
  );
  assert.match(html, /data-do="approve-merge"[^>]*data-value="patch-9"/);
});

test('a pull request address that is not a web address is not a link', () => {
  const pullRequest = { number: 7, url: 'javascript:alert(1)' };
  const html = decideView(stateWith({ waitingFor: 'merge-approval', pullRequest }));
  assert.doesNotMatch(html, /href=|<button/);
});

test('questions show one by one with one answer box', () => {
  const run = { state: 'needs-input' as const, waitingFor: 'answer' as const };
  const html = decideView(stateWith({ ...run, questions: ['Which page?', 'Which user?'] }));
  assert.match(html, /<li>Which page\?<\/li><li>Which user\?<\/li>/);
  assert.equal(html.match(/<textarea/g)?.length, 1);
  assert.match(html, /<label[^>]*for="answer"[\s\S]*data-do="answer"[^>]*data-text="answer"/);
});

test('a run with nothing to decide gives an empty string', () => {
  assert.equal(decideView(stateWith({ waitingFor: 'slot' })), '');
  assert.equal(decideView(stateWith({}, { selected: null })), '');
});
