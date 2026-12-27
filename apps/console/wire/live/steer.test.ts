// Shows where typed words go: to the question, to the builder, or back into the bar.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../accounts/api.ts';
import { fakeWire } from '../fake-wire.ts';
import { unguard } from '../sign-in/guard.ts';
import { speak } from './steer.ts';

test('words typed during a build go to the builder', async () => {
  const { wire, sent, toasts, run } = fakeWire();
  run.stage = 'build';
  await speak(wire, 'Keep it small');
  assert.deepEqual(sent, [{ path: `/api/runs/${run.id}/steer`, body: { text: 'Keep it small' } }]);
  assert.match(toasts.join(' '), /The builder is told now\./);
});

test('each stage says when the builder reads the note', async () => {
  const says = {
    intake: /reads it when it starts\.$/,
    'gate-plan': /reads it when it starts\. To change the plan, comment on the plan page\.$/,
    verify: /reads it if the work comes back\.$/,
    'gate-merge': /reads it if the work comes back\.$/,
  } as const;
  for (const [stage, words] of Object.entries(says)) {
    const { wire, toasts, run } = fakeWire();
    run.stage = stage as keyof typeof says;
    await speak(wire, 'Keep it small');
    assert.match(toasts[0] ?? '', words, stage);
  }
});

test('a paused build reads the note when it goes on', async () => {
  const { wire, toasts, run } = fakeWire();
  Object.assign(run, { stage: 'build', status: 'paused' });
  await speak(wire, 'Keep it small');
  assert.match(toasts[0] ?? '', /reads it when it starts/);
});

test('when the factory asked something, the words are the answer', async () => {
  const { wire, sent, run } = fakeWire();
  run.waitingFor = 'answer';
  await speak(wire, 'Use UTC');
  assert.equal(sent[0]?.path, `/api/runs/${run.id}/answer`);
});

test('a run that is over takes no note, and the words stay', async () => {
  for (const status of ['done', 'failed', 'stopped'] as const) {
    const { wire, sent, toasts, run, bar } = fakeWire();
    run.status = status;
    await speak(wire, 'Keep it small');
    assert.deepEqual([sent, bar.value], [[], 'Keep it small']);
    assert.match(toasts[0] ?? '', /This run is over/);
  }
});

test('a refused note goes back in the bar', async () => {
  const { wire, bar, toasts } = fakeWire(new Refusal(403, 'You may not steer'));
  await speak(wire, 'Keep it small');
  assert.equal(bar.value, 'Keep it small');
  assert.match(unguard(toasts[0] ?? ''), /You may not steer/);
});
