/** Asks an agent for JSON and refuses any answer that does not fit. One retry, with the reason. */
import { type Agent, AgentFailed, type AgentTask } from '#contracts/ports/agent.ts';

/** Returns the typed answer, or throws an `Error` whose message tells the agent what to fix. */
export type Check<T> = (value: unknown) => T | Promise<T>;

function readJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('The answer holds no JSON object');
  return JSON.parse(text.slice(start, end + 1));
}

export async function askJson<T>(agent: Agent, task: AgentTask, check: Check<T>): Promise<T> {
  let prompt = `${task.prompt}\n\nAnswer with one JSON object and nothing else.`;
  let reason = '';
  for (let turn = 0; turn < 2; turn += 1) {
    const answer = await agent.ask({ ...task, prompt });
    try {
      return await check(readJson(answer.text));
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error);
      prompt = `${task.prompt}\n\nYour last answer was refused: ${reason}\nAnswer with one JSON object and nothing else.`;
    }
  }
  throw new AgentFailed(task.worker, `no usable answer: ${reason}`);
}
