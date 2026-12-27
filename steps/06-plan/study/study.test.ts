import assert from 'node:assert/strict';
import { test } from 'node:test';
import { good, setUp, study, TOTAL } from '../fixtures.ts';

const withStudy = (over: object) => ({ ...good, study: { ...study, ...over } });
const today = (source: object) =>
  withStudy({ today: [{ says: 'The total is not rounded', sources: [source] }] });

/** The words the agent is sent back with when its first answer is refused. */
async function refusal(first: object): Promise<string> {
  const { context, agent, run } = await setUp(first, good);
  await run();
  assert.deepEqual(await context.evidence.latest('plan'), good);
  return agent.tasks[1]?.prompt ?? '';
}

test('the factory finds the line itself, whatever line the agent names', async () => {
  for (const source of [
    { path: 'src/a.ts', quote: TOTAL },
    { path: 'src/a.ts', line: 99, quote: 'total = (a, b) => a + b' },
  ]) {
    const { context, run } = await setUp(today(source));
    await run();
    const plan = await context.evidence.latest('plan');
    const [found] = plan?.study?.today[0]?.sources ?? [];
    assert.deepEqual(found, { ...source, line: 2 });
  }
});

test('a quote that is not in the file, or a file that is not there, is refused', async () => {
  const lie = await refusal(today({ path: 'src/a.ts', quote: 'Math.round(a + b)' }));
  assert.match(lie, /refused: "Math\.round\(a \+ b\)" is not in src\/a\.ts/);
  const gone = await refusal(today({ path: 'src/none.ts', quote: TOTAL }));
  assert.match(gone, /refused: src\/none\.ts is not in the code/);
  assert.match(await refusal(today({ path: 'src/a.ts', quote: 'a' })), /refused: .*too short/);
  assert.match(await refusal(today({ path: '../../x', quote: TOTAL })), /is not in the code/);
});

test('an earlier change is a source when its title matches', async () => {
  const done = (quote: string, commit?: string) => (base: string) =>
    withStudy({
      alreadyDone: [{ says: 'It began', sources: [{ commit: commit ?? base, quote }] }],
    });
  const { context, agent, run } = await setUp(
    done('Never happened'),
    done('Start', 'ffffffffff'),
    done('Start'),
  );
  await run();
  const prompts = agent.tasks.map((task) => task.prompt);
  assert.match(prompts[1] ?? '', /refused: "Never happened" is not the title of/);
  assert.match(prompts[2] ?? '', /refused: ffffffffff is not a change in this code/);
  const plan = await context.evidence.latest('plan');
  assert.equal(plan?.study?.alreadyDone[0]?.says, 'It began');
});

test('a finding with no source, and a study with no rules or story, are refused', async () => {
  const bare = withStudy({ today: [{ says: 'Trust me', sources: [] }] });
  assert.match(await refusal(bare), /refused: "Trust me" has no source/);
  assert.match(await refusal(withStudy({ rules: [] })), /refused: "rules" must hold/);
  assert.match(await refusal(withStudy({ stories: [] })), /refused: "stories" must hold/);
  assert.match(await refusal(withStudy({ today: [] })), /refused: "today" must hold/);
  assert.match(await refusal(withStudy({ risks: 'none' })), /refused: /);
  const { study: _none, ...old } = good;
  assert.match(await refusal(old), /refused: /);
});

test('a plan that forgets a file that uses the changed file is refused', async () => {
  assert.match(await refusal(withStudy({ impact: [] })), /refused: "impact" leaves out src\/b\.ts/);
});

test('the prompt carries the facts the factory found, as outside text', async () => {
  const { agent, run } = await setUp(good);
  await run();
  const prompt = agent.tasks[0]?.prompt ?? '';
  assert.match(prompt, /<facts>\n[\s\S]*src\/b\.ts[\s\S]*docs\/money\.md[\s\S]*\n<\/facts>/);
});
