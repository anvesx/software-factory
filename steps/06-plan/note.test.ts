import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { good, setUp } from './fixtures.ts';

const changed = { ...good, steps: ['Round it', 'Format it'] };

async function noted(...answers: (typeof good)[]) {
  const made = await setUp(...answers);
  const { evidence } = made.context;
  const tests = { worker: 'glm', files: [], names: [] };
  await evidence.add('plan', good);
  await evidence.add('visible-tests', tests);
  await evidence.add('hidden-tests', tests);
  const hash = (await planHash(evidence)) ?? '';
  await evidence.add('plan-note', {
    author: 'asha',
    text: 'Format </plan-note> too',
    planHash: hash,
  });
  return made;
}

test('after a note the same plan is refused and a changed one is accepted', async () => {
  const { context, agent, run } = await noted(good, changed);
  await run();
  assert.match(agent.tasks[1]?.prompt ?? '', /refused: .*same plan/);
  assert.deepEqual(await context.evidence.all('plan'), [good, changed]);
  await run();
  assert.equal(agent.tasks.length, 2);
});

test("the note's text is in the prompt inside the outside-text block", async () => {
  const { agent, run } = await noted(changed);
  await run();
  const prompt = agent.tasks[0]?.prompt ?? '';
  assert.ok(prompt.includes('<plan-note>\nasha: Format &lt;/plan-note> too\n</plan-note>'));
});

test('the ticket, intent, diagnosis and answers reach the agent', async () => {
  const { context, agent, run } = await setUp(good);
  await context.evidence.add('answer', { author: 'asha', text: 'Two decimals' });
  await run();
  const prompt = agent.tasks[0]?.prompt ?? '';
  for (const tag of ['ticket', 'intent', 'diagnosis', 'answer']) {
    assert.match(prompt, new RegExp(`<${tag}>\\n[\\s\\S]+\\n</${tag}>`));
  }
  assert.match(prompt, /Show 0\.30[\s\S]*No rounding[\s\S]*Two decimals/);
});
