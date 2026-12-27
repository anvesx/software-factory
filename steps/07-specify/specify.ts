/** Writes the tests before the code: one worker writes what the builder sees, another what it never sees. */

import type { Step } from '#contracts/handoff/step.ts';
import type { Agent, Worker } from '#contracts/ports/work/agent.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { Check } from '#packages/agent-kit/ask-json.ts';
import { askJson } from '#packages/agent-kit/ask-json.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { brokenCopies, newTests } from './checks/checks.ts';
import { cleanRoom } from './checks/clean-room.ts';
import { copiesPrompt, hiddenPrompt, visiblePrompt } from './prompts.ts';

type Deps = {
  visibleAgent: Worker;
  hiddenAgent: Worker;
  agent: Agent;
  sandbox: Sandbox;
  workDir: string;
};

const TEN_MINUTES = 600_000;

export function specifyStep(deps: Deps): Step {
  const { visibleAgent, hiddenAgent, agent, sandbox, workDir } = deps;
  if (visibleAgent === hiddenAgent) throw new Error(`${visibleAgent} may not write both test sets`);
  return async ({ run, ticket, repo, evidence }) => {
    const diagnosis = await evidence.latest('diagnosis');
    const plan = await evidence.latest('plan');
    if (!diagnosis) throw new Error('specify needs diagnosis evidence');
    if (!plan) throw new Error('specify needs plan evidence');
    const { base } = diagnosis;
    const remoteUrl = repo.remoteUrl;
    const room = await openRunRoom({ workDir, runId: run.id, name: 'read', remoteUrl });
    await room.checkout(base);
    const repoFiles = (await room.git('ls-files', '-z')).split('\0').filter(Boolean);
    const inRoom = cleanRoom({ room, sandbox, repo, base });
    const bench = { root: room.files, ticket, repo, sandbox, inRoom, repoFiles };
    const ask = <T>(worker: Worker, prompt: string, check: Check<T>) =>
      askJson(
        agent,
        { worker, prompt, cwd: room.files, mode: 'read', timeoutMs: TEN_MINUTES },
        check,
      );
    const brief = { ticket, repoFiles };
    try {
      const prompt = visiblePrompt(brief, plan, diagnosis);
      const visible = await ask(visibleAgent, prompt, newTests(bench, visibleAgent, null));
      const hidden =
        ticket.type === 'test-backfill'
          ? await ask(hiddenAgent, copiesPrompt(brief), brokenCopies(bench, hiddenAgent, visible))
          : await ask(hiddenAgent, hiddenPrompt(brief), newTests(bench, hiddenAgent, visible));
      await evidence.add('visible-tests', visible);
      await evidence.add('hidden-tests', hidden);
      return { kind: 'done', note: `${visible.names.length} visible tests written` };
    } catch (error) {
      // A crashed agent is not a failed check, so the runner may try the step again.
      if (!(error instanceof AgentFailed && error.message.includes('no usable answer')))
        throw error;
      return { kind: 'failed', reason: error.message };
    }
  };
}
