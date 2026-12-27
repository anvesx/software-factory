/** Picks the answer or error out of what the Python worker prints. */
import type { Worker } from '#contracts/ports/work/agent.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import type { SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { crashText } from '#packages/agent-kit/crash-text.ts';

export type WorkerAnswer = { text?: string; error?: string };

export function checked(result: SandboxResult, worker: Worker): string {
  const fail = (cause: string) => new AgentFailed(worker, `${cause}: ${crashText(result.output)}`);
  if (result.timedOut) throw fail('timed out');
  if (result.exitCode !== 0) throw fail(`exit ${result.exitCode ?? 'unknown'}`);
  const last = result.output.trim().split('\n').at(-1) ?? '';
  if (!last) throw fail('no answer');
  let parsed: WorkerAnswer | null;
  try {
    parsed = JSON.parse(last);
  } catch {
    throw fail(`not JSON: ${last}`);
  }
  if (parsed?.error) throw new AgentFailed(worker, parsed.error);
  if (!parsed?.text) throw fail('no answer');
  return parsed.text;
}
