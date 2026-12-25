/** Proves that only a signed approval of this exact plan, for this run, lets the build start. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { FakeSigner } from '#packages/test-kit/fakes.ts';
import { sampleContext } from '#packages/test-kit/samples.ts';
import { approveStep } from './approve.ts';

const signer = new FakeSigner();
const step = approveStep({ signer });
const tests = { worker: 'glm', files: [], names: ['adds'] };
const plan = { summary: 'Add', steps: ['Add'], paths: ['src'] };

async function planned() {
  const context = sampleContext();
  await context.evidence.add('plan', plan);
  await context.evidence.add('visible-tests', tests);
  await context.evidence.add('hidden-tests', tests);
  const hash = (await planHash(context.evidence)) ?? '';
  const approval = { runId: context.run.id, approver: 'ana', planHash: hash };
  return { context, hash, approval };
}

const waits = { kind: 'wait', waitingFor: 'plan-approval' };
const shape = async (context: Parameters<typeof step>[0]) => {
  const { note: _, ...rest } = (await step(context)) as { kind: string; note?: string };
  return rest;
};

test('without an approval it waits', async () => {
  const { context } = await planned();
  assert.deepEqual(await shape(context), waits);
});

test('a real approval of this plan passes and names the approver', async () => {
  const { context, approval } = await planned();
  await context.evidence.add('plan-approval', await signer.sign(approval));
  assert.deepEqual(await step(context), { kind: 'done', note: 'ana approved the plan' });
});

test('an approval of an older plan waits again', async () => {
  const { context, approval } = await planned();
  await context.evidence.add('plan-approval', await signer.sign(approval));
  await context.evidence.add('plan', { ...plan, summary: 'Add twice' });
  assert.deepEqual(await shape(context), waits);
});

test('an approval signed by another key waits', async () => {
  const { context, approval } = await planned();
  const record = await signer.sign(approval);
  await context.evidence.add('plan-approval', { ...record, keyId: 'other' });
  assert.deepEqual(await shape(context), waits);
});

test('an approval that belongs to another run waits', async () => {
  const { context, approval } = await planned();
  await context.evidence.add('plan-approval', await signer.sign({ ...approval, runId: 'run-2' }));
  assert.deepEqual(await shape(context), waits);
});

test('a note about this plan sends the run back, even after an approval', async () => {
  const { context, hash, approval } = await planned();
  await context.evidence.add('plan-approval', await signer.sign(approval));
  await context.evidence.add('plan-note', { author: 'bo', text: 'No', planHash: hash });
  assert.deepEqual(await step(context), {
    kind: 'failed',
    reason: 'bo left a note on the plan',
    sendBackTo: 'diagnosed',
  });
});

test('a note about an older plan does not send the run back', async () => {
  const { context } = await planned();
  await context.evidence.add('plan-note', { author: 'bo', text: 'No', planHash: 'old' });
  assert.deepEqual(await shape(context), waits);
});

test('a run without a plan and both test sets is an error', async () => {
  await assert.rejects(step(sampleContext()), /plan, visible-tests and hidden-tests/);
});
