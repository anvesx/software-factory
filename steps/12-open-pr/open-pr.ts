/** Step 12: the only step that pushes. It sends one clean commit made from the proven tree. */
import type { Patch } from '#contracts/handoff/evidence.ts';
import type { Step, StepContext } from '#contracts/handoff/step.ts';
import type { CodeHost } from '#contracts/ports/code-host.ts';
import type { Signer } from '#contracts/ports/signer.ts';
import { brokenRules } from '#packages/change-rules/rules.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { approvedPlan, verifiedPatch } from '#packages/proofs/proofs.ts';
import { freshRunRoom, openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { cleanCommit } from './commit.ts';
import { commitMessage, pullRequestText } from './text.ts';

export class MissingEvidence extends Error {
  override name = 'MissingEvidence';
}
export class UnsafePatch extends Error {
  override name = 'UnsafePatch';
}

/** The build room's own commits stay behind; only the tree is used. */
async function takeChecked(context: StepContext, room: GitRoom, build: GitRoom, patch: Patch) {
  await room.take(build, patch.commit);
  if ((await room.treeOf(patch.commit)) !== patch.tree) {
    throw new UnsafePatch(`Commit ${patch.commit} is not the verified tree ${patch.tree}`);
  }
  const plan = await context.evidence.latest('plan');
  const tests = await context.evidence.latest('visible-tests');
  const approvedTests = tests?.files.map((file) => file.path) ?? [];
  const changes = await room.changes(patch.base, patch.commit);
  const broken = brokenRules(changes, {
    allowedPaths: [...(plan?.paths ?? []), ...approvedTests],
    protectedPaths: context.repo.protectedPaths,
    approvedTests,
  });
  if (broken.length > 0) throw new UnsafePatch(broken.join('; '));
  return changes;
}

export function openPrStep(deps: {
  codeHost: CodeHost;
  signer: Signer;
  workDir: string;
  now: () => Date;
}): Step {
  return async (context) => {
    const { run, ticket, evidence } = context;
    const proof = { runId: run.id, evidence, signer: deps.signer };
    const approval = await approvedPlan(proof);
    if (!approval) throw new MissingEvidence('No valid plan-approval for this plan');
    const patch = await verifiedPatch(proof);
    if (!patch) throw new MissingEvidence('No passed verify-result for this patch');
    const held = await evidence.latest('pull-request');
    if (held?.patchId === patch.patchId && held.base === patch.base) {
      return { kind: 'done', note: 'The pull request already holds this patch' };
    }

    const { remoteUrl } = deps.codeHost;
    const place = { workDir: deps.workDir, runId: run.id, remoteUrl };
    const room = await freshRunRoom({ ...place, name: 'push' });
    const build = await openRunRoom({ ...place, name: 'build' });
    const changes = await takeChecked(context, room, build, patch);

    const message = commitMessage({ ticket, run, approval, worker: patch.worker });
    const gitDir = `${deps.workDir}/${run.id}/push/git`;
    const commit = await cleanCommit({ gitDir, ...patch, message, at: deps.now() });
    const branch = `factory/${ticket.id}`;
    // --force covers this one refspec. The room's git already turns every hook off.
    await room.git('push', '-q', '--force', remoteUrl, `${commit}:refs/heads/${branch}`);

    const checks = (await evidence.latest('checks')) ?? [];
    const plan = await evidence.latest('plan');
    const text = pullRequestText({ ticket, approval, patch, changes, checks, plan });
    const opened = await deps.codeHost.openPullRequest({ branch, ...text });
    const { number, url } = opened;
    const record = { number, url, headCommit: commit, base: patch.base, patchId: patch.patchId };
    await evidence.add('pull-request', record);
    return { kind: 'done', note: `Pull request ${number} holds the change` };
  };
}
