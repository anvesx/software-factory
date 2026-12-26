/** Stands in for the model tools in tests. It answers by what it is asked, so a restart is safe. */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Agent, AgentTask } from '#contracts/ports/agent.ts';

const testOf = (name: string) => `import assert from 'node:assert/strict';
import test from 'node:test';
import * as greetings from '../greet.mjs';

test('${name}', () => assert.equal(greetings.wave?.(), 'wave'));
`;

const tests = (file: string, name: string) => ({
  files: [{ path: file, content: testOf(name) }],
  names: [name],
});

const ANSWERS: [string, unknown][] = [
  ['Judge whether', { verdict: 'clear', goal: 'Add wave()', outOfScope: ['Anything else'] }],
  ['find where the change', { cause: 'greet.mjs has no wave', files: ['greet.mjs'] }],
  ['Write the plan', { summary: 'Add wave()', steps: ['Export wave'], paths: ['greet.mjs'] }],
  ['Write tests from the ticket alone', tests('test/wave-hidden.test.mjs', 'wave answers')],
  ['Write the tests for this ticket', tests('test/wave.test.mjs', 'wave waves')],
];

async function build(task: AgentTask) {
  const change = "export const greet = () => 'hello';\nexport const wave = () => 'wave';\n";
  await writeFile(path.join(task.cwd, 'greet.mjs'), change);
  return 'Added wave.';
}

export function fakeAgent(): Agent {
  return {
    async ask(task) {
      const found = ANSWERS.find(([words]) => task.prompt.includes(words))?.[1];
      const review = { blocks: false, findings: [] };
      const text = task.prompt.startsWith('Your one job')
        ? await build(task)
        : JSON.stringify(found ?? review);
      return { text, worker: task.worker, tookMs: 1 };
    },
  };
}
