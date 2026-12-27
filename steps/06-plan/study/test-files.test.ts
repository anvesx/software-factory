/** Who may plan a change to a test file: only a ticket whose work is the tests themselves. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WorkType } from '#contracts/ports/work/ticket-source.ts';
import { good, setUp } from '../fixtures.ts';

const naming = (file: string) => ({ ...good, paths: ['src/a.ts', file] });

async function planned(type: WorkType, ...answers: (typeof good)[]) {
  const made = await setUp(...answers);
  made.context.ticket.type = type;
  await made.run();
  const plan = await made.context.evidence.latest('plan');
  return { plan, prompts: made.agent.tasks.map((task) => task.prompt) };
}

for (const type of ['bug-fix', 'small-feature'] as const) {
  test(`a ${type} plan that names a test file is refused and told why`, async () => {
    const { plan, prompts } = await planned(type, naming('src/total.test.mjs'), good);
    assert.match(prompts[1] ?? '', /refused: src\/total\.test\.mjs is a test file.*another step/);
    assert.deepEqual(plan, good);
  });

  test(`the ${type} prompt says to name no test file`, async () => {
    const { prompts } = await planned(type, good);
    assert.match(
      prompts[0] ?? '',
      /Another step writes the tests.*cannot change.*no test file in "paths" or "steps"/,
    );
  });
}

test('a test-backfill plan may name a test file, and its prompt does not forbid it', async () => {
  const answer = naming('src/total.test.mjs');
  const { plan, prompts } = await planned('test-backfill', answer);
  assert.deepEqual(plan, answer);
  assert.doesNotMatch(prompts[0] ?? '', /test file|writes the tests/);
});

test('a file in a tests folder is refused for a bug-fix', async () => {
  const { prompts } = await planned('bug-fix', naming('src/tests/total.mjs'), good);
  assert.match(prompts[1] ?? '', /refused: src\/tests\/total\.mjs is a test file/);
});

test('a look-alike name and a folder are accepted for a bug-fix', async () => {
  for (const file of ['src/contest.mjs', 'src/tests']) {
    const answer = naming(file);
    assert.deepEqual((await planned('bug-fix', answer)).plan, answer);
  }
});
