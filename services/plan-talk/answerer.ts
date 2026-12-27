/** Answers questions about waiting plans. A failed answer is told to the person, never tried again by itself. */
import type { Run } from '#contracts/handoff/run.ts';
import type { Agent, AgentTask } from '#contracts/ports/work/agent.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { talkPrompt } from './talk-prompt.ts';

type Helper = { ticket: Ticket; agent: Agent; worker: AgentTask['worker']; cwd: string };

type Parts = {
  store: RunStore;
  customerId: string;
  /** The agent for this run, in a folder that holds the code the plan is about. */
  helper(run: Run): Promise<Helper>;
  timeoutMs: number;
  log(line: string): void;
};

export function planAnswerer({ store, customerId, helper, timeoutMs, log }: Parts) {
  /** One answer at a time for each run. */
  const busy = new Map<string, Promise<void>>();

  async function tick(): Promise<void> {
    try {
      for (const run of await store.list(customerId)) {
        if (run.waitingFor !== 'plan-approval' || busy.has(run.id)) continue;
        const work = answerIfAsked(run)
          .catch((error) => log(`${run.ticketId}: could not store an answer: ${reason(error)}`))
          .finally(() => busy.delete(run.id));
        busy.set(run.id, work);
      }
    } catch (error) {
      log(`Could not look for questions: ${reason(error)}`);
    }
  }

  async function answerIfAsked(run: Run): Promise<void> {
    const evidence = store.evidence(run);
    const hash = await planHash(evidence);
    const newest = (await evidence.all('plan-chat')).at(-1);
    if (hash === null || !newest?.author || newest.planHash !== hash) return;
    const text = await answer(run, hash).catch((error) => {
      log(`${run.ticketId}: ${reason(error)}`);
      return `I could not answer that: ${reason(error).replace(/\.$/, '')}. Ask again.`;
    });
    await evidence.add('plan-chat', { author: null, text, planHash: hash });
  }

  async function answer(run: Run, hash: string): Promise<string> {
    const { ticket, agent, worker, cwd } = await helper(run);
    const prompt = await talkPrompt({ ticket, evidence: store.evidence(run), planHash: hash });
    const { text } = await agent.ask({ worker, prompt, cwd, mode: 'read', timeoutMs });
    if (text.trim() === '') throw new Error('the agent said nothing');
    return text.trim();
  }

  const idle = async () => void (await Promise.all(busy.values()));
  return { tick, idle };
}

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));
