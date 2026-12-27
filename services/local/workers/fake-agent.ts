/** Stands in for the model tools in tests. It answers by what it is asked, so a restart is safe. */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Agent, AgentTask } from '#contracts/ports/work/agent.ts';
import { sampleStudy } from '#packages/test-kit/study.ts';

/** Real plans put code words inside a sentence. */
const PLAN_STEP = 'In `greet.mjs`, export `wave` next to `greet`, so other files can call it';

const PLAN = {
  summary: 'Add wave()',
  steps: [PLAN_STEP],
  paths: ['greet.mjs'],
  study: sampleStudy('greet.mjs', 1, "export const greet = () => 'hello';"),
};

/** Said in Markdown, as a real model does. */
export const CHAT_ANSWER = 'Yes. `greet.mjs` line 1 has only **greet**, so nothing else breaks.';

const ANSWERS: [string, unknown][] = [
  ['Judge whether', { verdict: 'clear', goal: 'Add wave()', outOfScope: ['Anything else'] }],
  ['find where the change', { cause: 'greet.mjs has no wave', files: ['greet.mjs'] }],
  ['Write the plan', PLAN],
  ['Write tests from the ticket alone', tests('test/wave-hidden.test.mjs', 'wave answers')],
  ['Write the tests for this ticket', tests('test/wave.test.mjs', 'wave waves')],
];

/** The whole of greet.mjs once the ticket is done. */
export const CHANGED = "export const greet = () => 'hello';\nexport const wave = () => 'wave';\n";

export function fakeAgent(): Agent {
  return {
    async ask(task) {
      const building = task.prompt.startsWith('Your one job');
      const text = building ? await build(task) : answerTo(task.prompt);
      return { text, worker: task.worker, tookMs: 1 };
    },
  };
}

/** What a model says to a prompt that asks for words, not for a change. */
export function answerTo(prompt: string): string {
  if (prompt.startsWith('You help a person improve the plan')) return CHAT_ANSWER;
  const found = ANSWERS.find(([words]) => prompt.includes(words))?.[1];
  return JSON.stringify(found ?? { blocks: false, findings: [] });
}

async function build(task: AgentTask) {
  await writeFile(path.join(task.cwd, 'greet.mjs'), CHANGED);
  return 'Added wave.';
}

function tests(file: string, name: string) {
  return { files: [{ path: file, content: testOf(name) }], names: [name] };
}

function testOf(name: string): string {
  return `import assert from 'node:assert/strict';
import test from 'node:test';
import * as greetings from '../greet.mjs';

test('${name}', () => assert.equal(greetings.wave?.(), 'wave'));
`;
}
