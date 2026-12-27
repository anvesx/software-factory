/** Asks an agent for JSON and refuses any answer that does not fit. Two retries, each shown what was refused and why. */
import type { Agent, AgentTask } from '#contracts/ports/work/agent.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import { outsideText } from './outside-text.ts';

const TRIES = 3;
const MOST_SHOWN = 20_000;

/** Returns the typed answer, or throws an `Error` whose message tells the agent what to fix. */
export type Check<T> = (value: unknown) => T | Promise<T>;

export async function askJson<T>(agent: Agent, task: AgentTask, check: Check<T>): Promise<T> {
  let prompt = `${task.prompt}\n\nAnswer with one JSON object and nothing else.`;
  let reason = '';
  for (let turn = 0; turn < TRIES; turn += 1) {
    const answer = await agent.ask({ ...task, prompt });
    try {
      return await check(readJson(answer.text));
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error);
      const refused = outsideText('refused-answer', answer.text.slice(0, MOST_SHOWN));
      prompt = `${task.prompt}\n\n${refused}\n\nYour last answer was refused: ${reason}\nAnswer with one JSON object and nothing else.`;
    }
  }
  throw new AgentFailed(task.worker, `no usable answer: ${reason}`);
}

// A code snippet before the answer has braces too, so each `{` gets a turn.
function readJson(text: string): unknown {
  const end = text.lastIndexOf('}');
  let failure: unknown;
  for (let at = text.indexOf('{'); at >= 0 && at < end; at = text.indexOf('{', at + 1)) {
    try {
      return JSON.parse(text.slice(at, end + 1));
    } catch (error) {
      failure ??= error;
    }
  }
  throw failure ?? new Error('The answer holds no JSON object');
}
