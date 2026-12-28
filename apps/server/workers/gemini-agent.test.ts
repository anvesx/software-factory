/** Reading goes to the Google ADK agent, editing to the Antigravity one. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Agent, AgentTask } from '#contracts/ports/work/agent.ts';
import { geminiAgent } from './gemini-agent.ts';

const task: AgentTask = {
  worker: 'gemini-pro',
  prompt: 'Go',
  cwd: '/room',
  mode: 'read',
  timeoutMs: 1000,
};

function named(text: string, asked: AgentTask[]): Agent {
  return {
    ask: async (given) => {
      asked.push(given);
      return { text, worker: given.worker, tookMs: 1 };
    },
  };
}

test('each kind of work reaches its own agent, unchanged', async () => {
  const reads: AgentTask[] = [];
  const edits: AgentTask[] = [];
  const agent = geminiAgent({ reader: named('read', reads), editor: named('edited', edits) });
  const edit = { ...task, mode: 'edit' as const };
  assert.equal((await agent.ask(task)).text, 'read');
  assert.equal((await agent.ask(edit)).text, 'edited');
  assert.deepEqual([reads, edits], [[task], [edit]]);
});
