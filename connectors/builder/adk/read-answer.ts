/** Reads the worker's result: its last line is one JSON object with the answer or the error. */
import { z } from 'zod';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import type { SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { crashText } from '#packages/agent-kit/crash-text.ts';

const Answer = z.object({ text: z.string().min(1) }).or(z.object({ error: z.string().min(1) }));

export function readAnswer(result: SandboxResult, worker: Worker): string {
  if (result.timedOut) throw new AgentFailed(worker, 'timed out');
  const answer = answerIn(lastLine(result.output));
  if (answer && 'error' in answer) throw new AgentFailed(worker, answer.error);
  const end = crashText(result.output);
  if (result.exitCode !== 0) throw new AgentFailed(worker, `exit ${result.exitCode}: ${end}`);
  if (!answer) throw new AgentFailed(worker, `no answer: ${end}`);
  return answer.text;
}

function lastLine(text: string): string {
  return (
    text
      .split('\n')
      .filter((line) => line.trim())
      .pop() ?? ''
  );
}

function answerIn(line: string): z.infer<typeof Answer> | null {
  try {
    return Answer.parse(JSON.parse(line));
  } catch {
    return null;
  }
}
