import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifiedPatch } from '#packages/proofs/proofs.ts';
import { hidden, verify, visible } from './scene.ts';

const HIDDEN_FAILED = 'a hidden test about the ticket failed';

test('a right change passes and verifiedPatch accepts it', async () => {
  const { run, told, evidence, signer } = await verify();
  assert.equal((await run()).kind, 'done');
  assert.ok((await told()).checks?.every((check) => check.passed));
  assert.ok(await verifiedPatch({ runId: 'run-1', evidence, signer }));
});

test('a broken hidden test fails the run without telling its name or content', async () => {
  const files = { 'src/add.mjs': 'export const add = (a, b) => (a === 1 ? 3 : 0);\n' };
  const { run, told } = await verify({ files });
  const result = await run();
  assert.equal(result.kind === 'failed' && result.sendBackTo, 'building');
  const { checks, feedback, signed } = await told();
  assert.equal(signed?.payload.passed, false);
  assert.deepEqual(feedback, { from: 'verify', problems: [HIDDEN_FAILED] });
  const shown = JSON.stringify([checks, feedback, result]);
  assert.ok(!shown.includes(hidden.names[0] ?? ''), shown);
  assert.ok(!shown.includes('secret') && !shown.includes('-4'), shown);
});

test('a backfill test that passes against a broken copy fails the run', async () => {
  const copy = (content: string) => ({ path: 'src/add.mjs', content });
  const caught = copy('export const add = () => 0;\n');
  const missed = copy('export const add = (a, b) => Math.abs(a) + Math.abs(b);\n');
  const copies = (files: (typeof caught)[]) => ({ worker: 'h', names: visible.names, files });
  const good = await verify({ backfill: true, hidden: copies([caught]) });
  assert.equal((await good.run()).kind, 'done');
  const bad = await verify({ backfill: true, hidden: copies([caught, missed]) });
  assert.equal((await bad.run()).kind, 'failed');
  assert.deepEqual((await bad.told()).feedback?.problems, [HIDDEN_FAILED]);
});
