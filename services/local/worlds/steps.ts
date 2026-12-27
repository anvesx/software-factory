/** Which step runs in each of the sixteen states. A state left out does not compile. */

import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Step } from '#contracts/handoff/step.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import type { RunState } from '#contracts/run-states/states.ts';
import { screenStep } from '#steps/01-screen/screen.ts';
import { checkStep } from '#steps/02-check/check.ts';
import { sizeStep } from '#steps/03-size/size.ts';
import { queueStep } from '#steps/04-queue/queue.ts';
import { diagnoseStep } from '#steps/05-diagnose/diagnose.ts';
import { planStep } from '#steps/06-plan/plan.ts';
import { specifyStep } from '#steps/07-specify/specify.ts';
import { approveStep } from '#steps/08-approve/approve.ts';
import { beginStep } from '#steps/09-begin/begin.ts';
import { buildStep } from '#steps/10-build/build.ts';
import { verifyStep } from '#steps/11-verify/verify.ts';
import { openPrStep } from '#steps/12-open-pr/open-pr.ts';
import { reviewStep } from '#steps/13-review/review.ts';
import { mergeStep } from '#steps/14-merge/merge.ts';
import { watchStep } from '#steps/15-watch/watch.ts';
import { startersFrom } from '../watching/starters.ts';
import type { Parts } from './parts.ts';

export function steps(
  parts: Parts & { tickets: TicketSource; codeHost: CodeHost; repo: RepoProfile },
): Record<RunState, Step | null> {
  const { settings, agent, sandbox, signer, store, tickets, codeHost, people } = parts;
  const { workers, maxAttempts, maxFiles } = settings;
  const workDir = parts.workDir;
  const room = { agent, sandbox, workDir };
  const release = { codeHost, signer, workDir };
  const reader = settings.workers.reader;
  return {
    received: screenStep({
      starters: startersFrom(people),
      filter: parts.filter,
    }),
    screened: checkStep({ agent, workDir, otherTickets: () => tickets.list(), worker: reader }),
    checked: sizeStep({ maxFiles, maxAttempts }),
    sized: queueStep({ listRuns: () => store.list(parts.customerId), limit: settings.runLimit }),
    queued: diagnoseStep({ ...room, worker: reader }),
    diagnosed: planStep({ ...room, worker: reader }),
    planned: specifyStep({
      ...room,
      visibleAgent: workers.visible,
      hiddenAgent: workers.hidden,
    }),
    specified: approveStep({ signer }),
    approved: beginStep({ signer, sandbox, workDir }),
    building: buildStep({
      ...room,
      workers: workers.builders,
      timeoutMs: settings.buildMinutes * 60_000,
    }),
    verifying: verifyStep({ sandbox, signer, workDir }),
    'pr-open': openPrStep({ ...release, now: parts.now }),
    'in-review': reviewStep({ ...release, agent, reviewers: workers.reviewers }),
    merging: mergeStep({ ...release, tickets }),
    trial: watchStep({ sandbox, codeHost, tickets, workDir }),
    closed: null,
  };
}
