import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { BASE_REF, openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { harness, hidden, visible } from './harness.ts';

test('after it the room holds the visible tests, BASE_REF is the base, and no hidden test file is there', async () => {
  const { step, ctx, base, place } = await harness();
  assert.equal((await step(ctx)).kind, 'done');
  const room = await openRunRoom(place);
  assert.equal(await room.commitOf(BASE_REF), base);
  assert.equal(await readFile(path.join(room.files, visible.path), 'utf8'), visible.content);
  assert.equal(existsSync(path.join(room.files, hidden.path)), false);
  assert.equal(await room.git('show', `HEAD:${visible.path}`), visible.content);
  await assert.rejects(room.git('cat-file', '-e', `HEAD:${hidden.path}`));
});

test('without a valid approval it throws and makes no room', async () => {
  const { step, ctx, place } = await harness();
  await ctx.evidence.add('plan', { summary: 'changed', steps: [], paths: [] });
  await assert.rejects(step(ctx), /plan-approval/);
  assert.equal(existsSync(path.join(place.workDir, place.runId, place.name)), false);
});

test('a failing full check returns needs-access whose what names the command', async () => {
  const { step, ctx, sandbox } = await harness(
    { 'fail.mjs': 'process.exit(1);\n' },
    { fullCheck: ['node', 'fail.mjs'] },
  );
  const res = await step(ctx);
  assert.equal(res.kind, 'needs-access');
  assert.match(res.what, /fail\.mjs/);
  assert.equal(sandbox.commands.filter((c) => c.args.includes('fail.mjs')).length, 3);
});

test('a check that fails once and then passes goes on', async () => {
  const code =
    "import fs from 'node:fs'; if (!fs.existsSync('m')) { fs.writeFileSync('m', '1'); process.exit(1); }";
  const { step, ctx } = await harness({ 'flaky.mjs': code }, { fullCheck: ['node', 'flaky.mjs'] });
  assert.equal((await step(ctx)).kind, 'done');
});

test('a second run changes nothing', async () => {
  const { step, ctx, place, sandbox } = await harness();
  assert.equal((await step(ctx)).kind, 'done');
  const room = await openRunRoom(place);
  const [head, cmds] = [await room.commitOf('HEAD'), sandbox.commands.length];
  assert.equal((await step(ctx)).kind, 'done');
  assert.equal(await room.commitOf('HEAD'), head);
  assert.equal(sandbox.commands.length, cmds);
});

test('a failing setup returns needs-access with the end of its output', async () => {
  const setup = ['node', '-e', 'console.error("setup failed end"); process.exit(1);'];
  const { step, ctx } = await harness({}, { setup });
  const res = await step(ctx);
  assert.equal(res.kind, 'needs-access');
  assert.match(res.what, /setup failed end/);
});
