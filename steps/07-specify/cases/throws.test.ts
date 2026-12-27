/** A bug whose symptom is a throw: the writer is told how to turn it into a failed assertion. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, setup, visibleAnswer } from '../fixtures.ts';

const THROWS = "export const total = () => { throw new TypeError('no total today'); };\n";

const rounds = (path: string, name: string, body: string) => {
  const content = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { total } from './total.mjs';
test('${name}', ${body});
`;
  return answer(name, [{ path, content }]);
};

const bare = rounds('src/a.test.mjs', 'rounds', '() => total(0.1, 0.2)');
const wrapped = '() => assert.doesNotReject(async () => total(0.1, 0.2))';

test('a bare call that throws is refused, and the writer is told to use doesNotReject', async () => {
  const { run, agent } = await setup([bare, bare, bare], { type: 'bug-fix' }, THROWS);
  const result = await run();
  const told = /if today’s code throws[^\n]*doesNotReject[^\n]*Crashed: rounds\n/;
  assert.match(result.kind === 'failed' ? result.reason : result.kind, told);
  assert.match(agent.tasks[1]?.prompt ?? '', told);
});

test('the same call inside doesNotReject is accepted, and both writers were told of it', async () => {
  const answers = [
    rounds('src/a.test.mjs', 'rounds', wrapped),
    rounds('src/hidden.test.mjs', 'rounds too', wrapped),
  ];
  const { run, agent } = await setup(answers, { type: 'bug-fix' }, THROWS);
  assert.equal((await run()).kind, 'done');
  assert.equal(agent.tasks.length, 2);
  for (const task of agent.tasks) {
    assert.match(task.prompt, /When today’s code throws[^\n]*doesNotReject\(async/);
  }
});

test('a backfill writer is not told about doesNotReject', async () => {
  const broken = [{ path: 'src/total.mjs', content: 'export const total = () => 0;\n' }];
  const answers = [visibleAnswer('0.1 + 0.2'), answer('ignored', broken)];
  const { run, agent } = await setup(answers, { type: 'test-backfill' });
  assert.equal((await run()).kind, 'done');
  for (const task of agent.tasks) assert.doesNotMatch(task.prompt, /doesNotReject|doesNotThrow/);
});
