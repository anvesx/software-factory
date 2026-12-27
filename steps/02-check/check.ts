/** Step 2: asks whether a ticket is clear, and records its goal before any work starts. */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import type { Step } from '#contracts/handoff/step.ts';
import type { Agent, AgentTask, Worker } from '#contracts/ports/work/agent.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import type { Check } from '#packages/agent-kit/ask-json.ts';
import { askJson } from '#packages/agent-kit/ask-json.ts';
import { judgePrompt, scopePrompt } from './prompt.ts';
import type { Intent } from './verdict.ts';
import { readIntent, readVerdict } from './verdict.ts';

const TIMEOUT_MS = 5 * 60_000;

export function checkStep(deps: {
  agent: Agent;
  workDir: string;
  otherTickets: () => Promise<Ticket[]>;
  worker: Worker;
}): Step {
  async function ask<T>(prompt: string, check: Check<T>): Promise<T> {
    await mkdir(deps.workDir, { recursive: true });
    const cwd = await mkdtemp(path.join(deps.workDir, 'check-'));
    try {
      const task = {
        worker: deps.worker,
        prompt,
        cwd,
        mode: 'read' as const,
        timeoutMs: TIMEOUT_MS,
      } satisfies AgentTask;
      return await askJson(deps.agent, task, check);
    } finally {
      await rm(cwd, { recursive: true, force: true });
    }
  }

  return async ({ ticket, evidence }) => {
    if (await evidence.latest('intent')) return { kind: 'done', note: 'The goal is already set' };
    const answers = await evidence.all('answer');
    const answered = answers.length > 0;
    const asked = { ticket, answers, others: await deps.otherTickets() };
    const found = await ask(judgePrompt(asked), (value) => readVerdict(value, answered));
    let intent: Intent;
    if (found.verdict === 'clear') {
      intent = { goal: found.goal, outOfScope: found.outOfScope };
    } else if (found.verdict === 'too-vague') {
      if (!answered) return { kind: 'needs-decision', questions: found.questions };
      return { kind: 'failed', reason: 'The ticket is still too vague after one answer' };
    } else if (answered) {
      intent = await ask(scopePrompt(asked), readIntent);
    } else {
      const reason = found.reason.replace(/\s+/g, ' ').trim();
      const question = `The check says "${found.name}": ${reason} Confirm this ticket should still be done.`;
      return { kind: 'needs-decision', questions: [question] };
    }
    await evidence.add('intent', intent);
    return { kind: 'done', note: 'The ticket is clear' };
  };
}
