/** The pull request text: the whole sample word for word, then runs with fewer records. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { sampleFacts } from './sample-facts.ts';
import { pullRequestText } from './text.ts';

const body = (over = {}) => pullRequestText(sampleFacts(over)).body;
const plan = sampleFacts().plan;

test('writes the sample word for word', () => {
  const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
  const wanted = read('./sample-pull-request.md') + read('./sample-pull-request-proof.md');
  assert.equal(body(), wanted);
  assert.equal(pullRequestText(sampleFacts()).title, 'V1-900 Fix the rounding in the total');
});

test('hidden tests are counted and never shown', () => {
  assert.doesNotMatch(body(), /hidden name|hidden-place|HIDDEN CONTENT|hidden test \d/);
  const checks = [
    { name: 'hidden test 1', passed: true, detail: '' },
    { name: 'hidden test 2', passed: false, detail: 'why' },
  ];
  assert.match(body({ checks }), /1 of 2 passed/);
  assert.match(body({ checks }), /\| Checks \| 1 of 2 passed \|/);
});

test('no email address appears', () => {
  const comments = [{ ...sampleFacts().comments[0], text: 'Ask bo@example.com first' }];
  assert.doesNotMatch(body({ comments }), /@example/);
  assert.match(body({ comments }), /Ask \(email removed\) first/);
});

test('a run with few records says less and has no empty part', () => {
  const small = { summary: 'Round it', steps: ['Round'], paths: ['src/a.ts'] };
  const none = { intent: null, diagnosis: null, visible: null, hidden: null };
  const text = body({ ...none, plan: small, checks: [], comments: [] });
  for (const gone of [/Before:/, /What the agent knew/, /never saw/, /\| Why/, /Not in this/]) {
    assert.doesNotMatch(text, gone);
  }
  assert.doesNotMatch(
    text,
    /old code|\*\*Choices|\*\*Assumed|Example tests|git fetch|null|undefined/,
  );
  assert.match(text, /\| Checks \| none recorded \|/);
  assert.match(text, /1\. Round\n/);
  assert.doesNotMatch(text, /\n\n\n/);
  assert.match(body({ plan: null }), /^\*\*Fix the rounding in the total\*\*/);
});

test('backfilled tests had to pass on the old code, and the text says that', () => {
  const ticket = { ...sampleFacts().ticket, type: 'test-backfill' as const };
  const text = body({ ticket });
  assert.match(text, /All of them had to pass there/);
  assert.doesNotMatch(text, /At least one had to fail/);
});

test('notes sent while building are listed, and a failed check is not called passed', () => {
  const notes = [{ id: 'n', author: 'ana@example.com', text: 'Keep it short', at: '' }];
  assert.match(body({ notes }), /\*\*What people told the builder\*\*\n- Keep it short\n/);
  const checks = [{ name: 'pnpm gate', passed: false, detail: '' }];
  assert.match(body({ checks }), /\| pnpm gate \| failed \|/);
});

test('files are named by what happened to them, and an odd path is never put in a command', () => {
  const changes = [
    { status: 'D', path: 'src/old.ts', mode: '000000' },
    { status: 'M', path: 'src/`a`.ts', mode: '100644' },
  ];
  assert.match(body({ changes }), /- deleted `src\/old\.ts`\n- changed `` src\/`a`\.ts ``\n/);
  const visible = { worker: 'w', names: ['x'], files: [{ path: 'a;rm x.test.ts', content: '' }] };
  assert.doesNotMatch(body({ visible }), /```bash/);
});

test('a very long text still fits in a GitHub pull request', () => {
  const steps = Array.from({ length: 3000 }, () => 'Round the sum again and again');
  const text = body({ plan: { ...plan, steps } });
  assert.ok(text.length <= 60_000);
  assert.match(text, /The rest did not fit\. Read the whole plan in the factory\.\n$/);
});
