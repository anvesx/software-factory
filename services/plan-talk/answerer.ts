/** Answers questions about waiting plans. A failed answer is told to the person, never tried again by itself. */
import type { Run } from '#contracts/handoff/run.ts';
import type { Agent, AgentTask } from '#contracts/ports/work/agent.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import type { Said } from './mirror.ts';
import { mirrorTo, reason } from './mirror.ts';
import { talkPrompt } from './talk-prompt.ts';

type Helper = { ticket: Ticket; agent: Agent; worker: AgentTask['worker']; cwd: string };

type Parts = {
  store: RunStore;
  customerId: string;
  /** The agent for this run, in a folder that holds the code the plan is about. */
  helper(run: Run): Promise<Helper>;
  timeoutMs: number;
  log(line: string): void;
  /** Mirrors completed plan answers into the asker’s private thread, when it exists. */
  said?(run: Run, message: Said): Promise<void>;
};

export function planAnswerer(parts: Parts) {
  const { store, customerId, log } = parts;
  /** One answer at a time for each run. */
  const busy = new Map<string, Promise<void>>();

  async function tick(): Promise<void> {
    try {
      for (const run of await store.list(customerId)) {
        if (run.waitingFor !== 'plan-approval' || busy.has(run.id)) continue;
        const work = answerIfAsked(parts, run)
          .catch((error) => log(`${run.ticketId}: could not store an answer: ${reason(error)}`))
          .finally(() => busy.delete(run.id));
        busy.set(run.id, work);
      }
    } catch (error) {
      log(`Could not look for questions: ${reason(error)}`);
    }
  }

  const idle = async () => void (await Promise.all(busy.values()));
  return { tick, idle };
}

async function answerIfAsked(parts: Parts, run: Run): Promise<void> {
  const { store, log, said } = parts;
  const evidence = store.evidence(run);
  const hash = await planHash(evidence);
  const chat = await evidence.all('plan-chat');
  const newest = chat.at(-1);
  if (hash === null || !newest?.author || newest.planHash !== hash) return;
  const text = await answer(parts, run, hash).catch((error) => {
    log(`${run.ticketId}: ${reason(error)}`);
    return `I could not answer that: ${reason(error).replace(/\.$/, '')}. Ask again.`;
  });
  await evidence.add('plan-chat', { author: null, text, planHash: hash });
  await mirrorTo({ said, log }, run, {
    question: newest.text,
    answer: text,
    author: newest.author,
    planHash: hash,
  });
}

async function answer({ store, helper, timeoutMs }: Parts, run: Run, hash: string) {
  const { ticket, agent, worker, cwd } = await helper(run);
  const prompt = await talkPrompt({ ticket, evidence: store.evidence(run), planHash: hash });
  const { text } = await agent.ask({ worker, prompt, cwd, mode: 'read', timeoutMs });
  if (text.trim() === '') throw new Error('the agent said nothing');
  return text.trim();
}
