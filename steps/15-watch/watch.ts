/** Looks at main after the merge: the full check, then every visible test by name. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Step, StepContext, StepResult } from '#contracts/handoff/step.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { freshRunRoom, setUpRoom } from '#packages/run-rooms/run-rooms.ts';
import type { Failure } from './health.ts';
import { lookAt } from './health.ts';

type Deps = { sandbox: Sandbox; codeHost: CodeHost; tickets: TicketSource; workDir: string };
type Records = {
  merge: EvidenceMap['merge'];
  visible: EvidenceMap['visible-tests'];
  pullRequest: EvidenceMap['pull-request'];
};

export function watchStep(deps: Deps): Step {
  return async (context) => {
    const records = await requiredRecords(context);
    const prepared = await prepareRoom(deps, context, records.merge);
    if ('result' in prepared) return prepared.result;
    const broken = await lookAt(deps.sandbox, context.repo, prepared.room.files, records.visible);
    if (!broken) return { kind: 'done', note: 'Main is healthy' };
    return reportFailure(deps, context, records.pullRequest.number, broken);
  };
}

async function requiredRecords({ evidence }: StepContext): Promise<Records> {
  const merge = await evidence.latest('merge');
  if (!merge) throw new Error('Missing merge evidence');
  const visible = await evidence.latest('visible-tests');
  if (!visible?.names.length) throw new Error('Missing visible-tests evidence');
  const pullRequest = await evidence.latest('pull-request');
  if (!pullRequest) throw new Error('Missing pull-request evidence');
  return { merge, visible, pullRequest };
}

async function prepareRoom(deps: Deps, { run, repo }: StepContext, merge: Records['merge']) {
  const room = await freshRunRoom({
    workDir: deps.workDir,
    runId: run.id,
    name: 'watch',
    remoteUrl: repo.remoteUrl,
  });
  await room.checkout(merge.commit);
  try {
    await setUpRoom(deps.sandbox, repo, room);
  } catch (error) {
    const result: StepResult = {
      kind: 'needs-access',
      what: error instanceof Error ? error.message : String(error),
    };
    return { result };
  }
  return { room };
}

async function reportFailure(
  deps: Deps,
  { run }: StepContext,
  pullRequest: number,
  failure: Failure,
) {
  const { reason, command, output } = failure;
  const text = `${reason}\nCommand: \`${command.join(' ')}\`\nOutput:\n${output.slice(-2000)}`;
  await deps.tickets.comment(run.ticketId, 'factory', text);
  await deps.codeHost.comment(pullRequest, text);
  return { kind: 'failed' as const, reason };
}
