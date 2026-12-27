import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../accounts/api.ts';
import { fakeWire } from '../fake-wire.ts';
import { makeRefresh } from '../live/refresh.ts';
import { answer } from '../panels/other-actions.ts';
import { detail, summary } from './sample.ts';

test('typed words are an answer only when the factory asked', async () => {
  const { wire, sent, toasts, run, bar } = fakeWire();
  await answer(wire, 'Use UTC');
  assert.equal(sent.length, 0);
  assert.match(toasts[0] ?? '', /not waiting for an answer/);
  assert.equal(bar.value, 'Use UTC', 'what was typed is not lost');
  run.waitingFor = 'answer';
  await answer(wire, 'Use UTC');
  assert.deepEqual(sent, [{ path: `/api/runs/${run.id}/answer`, body: { text: 'Use UTC' } }]);
});

test('a refused answer goes back in the bar, unless something new was typed there', async () => {
  const { wire, bar, run, S } = fakeWire(new Refusal(409, 'Too late'));
  run.waitingFor = 'answer';
  await answer(wire, 'Use UTC');
  assert.deepEqual([bar.value, S.draft], ['Use UTC', 'Use UTC']);
  bar.value = 'Use local time';
  await answer(wire, 'Use UTC');
  assert.equal(bar.value, 'Use local time');
});

test('a question that came between the list and the detail can be answered at once', async () => {
  const { wire, sent, toasts } = fakeWire();
  const asked = detail({ waitingFor: 'answer', questions: ['What should wave() say?'] });
  const answers: Record<string, unknown> = { '/api/runs': [summary()], '/api/tickets': [] };
  wire.api.get = async <T>(path: string) => (answers[path] ?? asked) as T;
  await makeRefresh(wire)();
  await answer(wire, 'Say hello');
  assert.equal(sent.length, 1, toasts.join(' '));
});
