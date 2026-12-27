/** Writes the tests before the code: one worker writes what the builder sees, another what it never sees. */

import type { Step, StepContext, StepResult } from '#contracts/handoff/step.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import type { Bench } from './checks/checks.ts';
import { cleanRoom } from './checks/clean-room.ts';
import { keepOrWrite } from './keep-or-write.ts';
import type { Writers } from './write-tests.ts';
import { writeHidden, writeVisible } from './write-tests.ts';

type Deps = Writers & { sandbox: Sandbox; workDir: string };

export function specifyStep(deps: Deps): Step {
  const { visibleAgent, hiddenAgent } = deps;
  if (visibleAgent === hiddenAgent) throw new Error(`${visibleAgent} may not write both test sets`);
  return async (context) => {
    const approved = await approvedWork(context.evidence);
    const bench = await openBench(deps, context, approved.diagnosis.base);
    try {
      const visible = await keepOrWrite(context.evidence, 'visible-tests', () =>
        writeVisible(deps, bench, approved),
      );
      await keepOrWrite(context.evidence, 'hidden-tests', () => writeHidden(deps, bench, visible));
      return { kind: 'done', note: `${visible.names.length} visible tests written` };
    } catch (error) {
      return refusedTests(error);
    }
  };
}

async function approvedWork(evidence: StepContext['evidence']) {
  const diagnosis = await evidence.latest('diagnosis');
  const plan = await evidence.latest('plan');
  if (!diagnosis) throw new Error('specify needs diagnosis evidence');
  if (!plan) throw new Error('specify needs plan evidence');
  return { diagnosis, plan };
}

/** The place where tests are written and tried: the code the diagnosis was made on. */
async function openBench(deps: Deps, context: StepContext, base: string): Promise<Bench> {
  const { run, ticket, repo } = context;
  const { sandbox, workDir } = deps;
  const remoteUrl = repo.remoteUrl;
  const room = await openRunRoom({ workDir, runId: run.id, name: 'read', remoteUrl });
  await room.checkout(base);
  const repoFiles = (await room.git('ls-files', '-z')).split('\0').filter(Boolean);
  const inRoom = cleanRoom({ room, sandbox, repo, base });
  return { root: room.files, ticket, repo, sandbox, inRoom, repoFiles };
}

/** A crashed agent is not a failed check, so it is thrown on and the runner may try again. */
function refusedTests(error: unknown): StepResult {
  if (!(error instanceof AgentFailed && error.message.includes('no usable answer'))) throw error;
  return { kind: 'failed', reason: error.message };
}
