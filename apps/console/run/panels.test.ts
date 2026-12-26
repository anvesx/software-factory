import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run, state } from './fixtures.ts';
import { makeRunView } from './run-view.ts';

const view = makeRunView(() => new Date('2026-01-01T10:05:00Z'));
const show = (over: Parameters<typeof run>[0]) => view(state({ selected: run(over) }));

test('a javascript: pull request address gives no link', () => {
  const html = show({ pullRequest: { number: 4, url: 'javascript:alert(1)' } });
  assert.ok(html.includes('Pull request #4'));
  assert.ok(!html.includes('href=') && !html.includes('javascript:'));
});

test('a web pull request address gives a safe link', () => {
  const html = show({ pullRequest: { number: 4, url: 'https://git.example/pr/4' } });
  assert.ok(html.includes('href="https://git.example/pr/4" rel="noopener noreferrer"'));
});

test('a long diff shows 400 lines and counts the rest', () => {
  const diff = `${Array.from({ length: 1000 }, (_, i) => `+line${i}`).join('\n')}\n`;
  const html = show({ diff });
  assert.equal(html.match(/class="add"/g)?.length, 400);
  assert.ok(html.includes('600 more lines'));
  assert.ok(!html.includes('line400<'));
});

test('added and removed lines are marked, file headers are not', () => {
  const html = show({ diff: '--- a/x\n+++ b/x\n-old\n+new\n same' });
  assert.equal(html.match(/class="del"/g)?.length, 1);
  assert.equal(html.match(/class="add"/g)?.length, 1);
});

test('checks, findings and history are written out', () => {
  const html = show({
    checks: [{ name: 'tests <b>', passed: false, detail: 'two failed' }],
    findings: ['no test for <x>'],
    history: [{ at: '2026-01-01T09:00:00Z', actor: 'bot', stage: 'spec', note: 'ok' }],
  });
  for (const part of ['tests &lt;b&gt;', 'Failed', 'two failed', 'no test for &lt;x&gt;']) {
    assert.ok(html.includes(part), part);
  }
  assert.ok(html.includes('1 h ago') && html.includes('<b>Spec</b>'));
});
