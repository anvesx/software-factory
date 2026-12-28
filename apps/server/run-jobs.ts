/**
 * The jobs the factory does on every tick: move runs on, post plans, read approvals on GitHub and
 * answer questions about a plan.
 */
import { githubApprovals } from '#services/github-approvals/github-approvals.ts';
import { planPoster } from '#services/plan-post/plan-post.ts';
import { stepRunner } from '#services/step-runner/step-runner.ts';
import { isStopped } from './factory-spending.ts';
import { startAnswerer } from './workers/plan-talk.ts';
import { runAgent } from './workers/recording.ts';
import type { Parts } from './worlds/parts.ts';
import { steps } from './worlds/steps.ts';

export function tickingJobs(parts: Parts, origin: string) {
  const runner = ticketRunner(parts);
  const poster = planPagePoster(parts, origin);
  const approvals = approvalReader(parts);
  const answerer = startAnswerer(parts);
  let lastRunner = Promise.resolve();
  let lastPoster = Promise.resolve();
  let lastApprovals = Promise.resolve();
  return {
    async tick() {
      if (await isStopped(parts.stores.factory)) return;
      lastRunner = runner.tick().catch((error) => console.error(error));
      lastPoster = poster.tick();
      lastApprovals = approvals.tick();
      void answerer.tick();
    },
    async idle() {
      await Promise.all([
        lastRunner.then(() => runner.idle()),
        lastPoster,
        lastApprovals,
        answerer.idle(),
      ]);
    },
  };
}

function ticketRunner(parts: Parts) {
  const { settings, store, customerId } = parts;
  return stepRunner({
    store,
    customerId,
    maxAttempts: settings.maxAttempts,
    world: async (run) => {
      const full = await parts.worlds.full(run);
      const agent = runAgent(parts, run);
      return { tickets: full.tickets, repo: full.repo, steps: steps({ ...parts, ...full, agent }) };
    },
  });
}

function planPagePoster(parts: Parts, origin: string) {
  const { store, customerId } = parts;
  return planPoster({
    store,
    customerId,
    tickets: async ({ ownerId }) => {
      if (!ownerId) throw new Error('This run has no owner');
      return parts.worlds.tickets(ownerId);
    },
    pageOf: (run) => `${origin}/plan.html?run=${run.id}`,
    now: Date.now,
    log: (line) => console.error(line),
  });
}

function approvalReader(parts: Parts) {
  const { store, customerId } = parts;
  return githubApprovals({
    store,
    customerId,
    signer: parts.signer,
    people: parts.people,
    userOfGitHub: (id) => parts.stores.connections.userOfGitHub(id),
    hostFor: async (run) => (await parts.worlds.full(run)).codeHost,
    now: Date.now,
    log: (line) => console.error(line),
  });
}
