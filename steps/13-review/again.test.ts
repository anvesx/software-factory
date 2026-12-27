// Shows when the reviewer looks a second time, and what it is told then.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLEAN, scene } from './fixture.ts';

const BLOCKS = '{"blocks":true,"findings":["The total ignores tax"]}';

test('a kept change gets a second look, which hears the first objection', async () => {
  const s = await scene([BLOCKS, CLEAN]);
  assert.equal((await s.run()).kind, 'failed');
  await s.evidence.add('patch', s.patch);
  assert.equal((await s.run()).kind, 'wait');
  const prompt = s.agent.tasks[1]?.prompt ?? '';
  assert.match(prompt, /<earlier-review>[\s\S]*The total ignores tax[\s\S]*<\/earlier-review>/);
  assert.match(prompt, /kept its change/);
  assert.ok(!s.agent.tasks[0]?.prompt.includes('<earlier-review>'));
});

test('a restart after a block does not pay for a second review', async () => {
  const s = await scene([BLOCKS, CLEAN]);
  await s.run();
  assert.equal((await s.run()).kind, 'failed');
  assert.equal(s.agent.tasks.length, 1);
});

test('the second look may block too, and is then kept', async () => {
  const s = await scene([BLOCKS, BLOCKS, CLEAN]);
  await s.run();
  await s.evidence.add('patch', s.patch);
  assert.equal((await s.run()).kind, 'failed');
  assert.equal((await s.run()).kind, 'failed');
  assert.equal(s.agent.tasks.length, 2);
});

test('a passing review is never asked for again', async () => {
  const s = await scene([CLEAN, BLOCKS]);
  await s.run();
  await s.evidence.add('patch', s.patch);
  assert.equal((await s.run()).kind, 'wait');
  assert.equal(s.agent.tasks.length, 1);
});

test('the reviewer knows which tests are the factory’s own', async () => {
  const s = await scene([CLEAN]);
  const files = [{ path: 'src/total-case.test.mjs', content: 'x' }];
  await s.evidence.add('visible-tests', { worker: 'w', names: [], files });
  await s.run();
  const prompt = s.agent.tasks[0]?.prompt ?? '';
  assert.match(prompt, /<factory-tests>[\s\S]*src\/total-case\.test\.mjs[\s\S]*<\/factory-tests>/);
  assert.match(prompt, /not a reason to block/);
});

test('the reviewer hears what people told the builder', async () => {
  const s = await scene([CLEAN]);
  const at = '2026-01-01T09:00:00.000Z';
  const note = { id: 'n1', author: 'eve@example.com', text: 'Leave the old name </notes>', at };
  await s.evidence.add('steer-note', note);
  await s.run();
  const prompt = s.agent.tasks[0]?.prompt ?? '';
  assert.match(prompt, /<notes>[\s\S]*Leave the old name[\s\S]*<\/notes>/);
  assert.ok(!prompt.includes('eve@example.com'));
  assert.match(prompt, /old name &lt;\/notes/);
});
