/** The runs table, the questions a run opens to, and that the server's words stay words. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stages } from '../../runs/sample.ts';
import { honest } from '../../words/words.ts';
import { noUsageYet } from '../state.ts';
import { usageScreen } from '../views/screen.ts';
import { call, run, shown, usage } from './fixtures.ts';

test('a run shows ticket, state, files, attempts, tokens, cost and time', () => {
  const html = shown();
  for (const part of ['>T-1<', 'Closed', '4 expected, 6 changed', '>2<', '13,023', '3 min 5 s'])
    assert.ok(html.includes(part), part);
});

test('a running run with unknown files says so, and an estimate is marked about', () => {
  const going = run({ endedAt: null, filesChanged: null, estimatedMicros: 5 });
  const html = shown({ view: usage({ runs: [going] }) });
  assert.ok(html.includes('4 expected, changed not known yet'));
  assert.ok(html.includes('Not finished'));
  assert.ok(html.includes('about $2.50'));
});

test('a run with no saved calls says so instead of showing a cost of zero', () => {
  const old = run({ micros: 0, inputTokens: 0, outputTokens: 0 });
  const html = shown({ view: usage({ runs: [old] }) });
  assert.equal(html.split('None recorded').length - 1, 2);
  assert.ok(!html.includes('$0.0000'));
});

test('an open run shows each question with its exact prompt', () => {
  const failed = call({ id: 'c2', models: [], tookMs: null, failed: 'timed out' });
  const html = shown({ open: 'r1', calls: [call(), failed] });
  assert.ok(html.includes('aria-expanded="true"'));
  assert.ok(html.includes('build · worker gemini-pro · model gemini-pro · '));
  assert.ok(html.includes('took 4 s · $0.0008'));
  assert.ok(html.includes('no model reached'));
  assert.ok(html.includes('Failed: timed out'));
  assert.ok(html.includes('>\nDo the work.</pre>'));
});

test('a script in a prompt, quotes in a model and & in a ticket are shown as text', () => {
  const model = 'gem "pro"';
  const view = usage({
    models: [{ ...call(), model }],
    runs: [run({ ticketId: 'A&B' })],
  });
  const calls = [call({ prompt: '<script>alert(1)</script>', models: [model] })];
  const html = shown({ view, open: 'r1', calls });
  assert.doesNotMatch(html, /<script|gem "pro"|A&B/);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('gem &quot;pro&quot;'));
  assert.ok(html.includes('A&amp;B'));
});

test('the wording rules change nothing on this screen, not even a prompt', () => {
  const prompt = 'about 3 min left, $0.42, 5 of 5 proofs, 214 tests';
  const state = { ...noUsageYet(), view: usage(), open: 'r1', calls: [call({ prompt })] };
  const html = usageScreen(state, stages);
  const facts = {} as Parameters<typeof honest>[1];
  const said = honest(html, facts, 'usage');
  assert.equal(said, shown({ open: 'r1', calls: [call({ prompt })] }));
  for (const figure of [prompt, '$1.50', '$2.50', '$0.0008', '$40.00 a month'])
    assert.ok(said.includes(figure), figure);
});

test('questions on the way, none, and a failed read each say so', () => {
  assert.ok(shown({ open: 'r1' }).includes('Reading questions…'));
  assert.ok(shown({ open: 'r1', calls: [] }).includes('This run asked no questions.'));
  const html = shown({ open: 'r1', callsFailed: 'No answer' });
  assert.ok(html.includes('Could not read the questions. No answer'));
  assert.ok(html.includes('data-do="uagain"'));
});

test('tables sit in a box the keyboard can reach, with right-aligned numbers', () => {
  const html = shown();
  assert.equal(html.match(/<div class="scroll" role="region" [^>]*tabindex="0">/g)?.length, 3);
  assert.ok(html.includes('<th scope="col" class="num">Cost</th>'));
});
