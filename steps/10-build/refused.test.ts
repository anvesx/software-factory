/** Changes that break a rule, or no change at all, are undone and fed back to the builder. */
import assert from 'node:assert/strict';
import { rm, symlink } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import type { AgentTask } from '#contracts/ports/work/agent.ts';
import { edit, setUp, VISIBLE } from './fixture.ts';

async function refused(act: (task: AgentTask) => Promise<void>, problem: RegExp) {
  const { step, context, evidence, room, start } = await setUp(act);
  const result = await step(context);
  assert.equal(result.kind, 'failed');
  assert.equal(result.kind === 'failed' && result.sendBackTo, 'building');
  assert.match((await evidence.latest('feedback'))?.problems.join('\n') ?? '', problem);
  assert.equal(await evidence.latest('patch'), null);
  assert.equal(await room.commitOf('HEAD'), start);
  assert.equal(await room.git('status', '--porcelain'), '');
}

test('an edit outside the plan is undone and the feedback names the file', () =>
  refused(edit('other.txt', 'changed\n'), /other\.txt is outside the plan/));

test('an agent that weakens a visible test is undone', () =>
  refused(edit(VISIBLE.path, 'expects anything\n'), /total\.test\.mjs/));

test('a symlink that the agent makes is refused', () =>
  refused(async (task) => {
    const at = path.join(task.cwd, 'src/total.mjs');
    await rm(at);
    await symlink('/etc/hosts', at);
  }, /src\/total\.mjs is a link/));

test('an agent that does nothing on attempt 1 gives feedback', () =>
  refused(async () => {
    // This case proves that an agent may return without editing.
  }, /changed no file/));
