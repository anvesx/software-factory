/** The patch, verification and approval actions exposed by the pull request test fixture. */
import type { Plan } from '#contracts/handoff/evidence.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import type { Fixture } from './fixtures.ts';

export function fixtureActions(scene: Fixture) {
  return { patch: patchAction(scene), verify: verifyAction(scene), approve: approveAction(scene) };
}

function patchAction({ room, remote, evidence }: Fixture) {
  return async function patch(content: string, path = 'src/total.ts') {
    await room.checkout(remote.commit);
    await room.write([{ path, content: 'draft\n' }]);
    await room.commit('agent draft');
    await room.write([{ path, content }]);
    const commit = await room.commit('agent secret message');
    const tree = await room.treeOf(commit);
    const made = { base: remote.commit, commit, tree, patchId: content, worker: 'codex' };
    await evidence.add('patch', made);
    return made;
  };
}

function verifyAction({ remote, evidence, signer }: Fixture) {
  return async function verify(tree: string, passed = true, base = remote.commit) {
    const result = { runId: 'run-1', base, tree, passed };
    await evidence.add('verify-result', await signer.sign(result));
  };
}

function approveAction({ evidence, signer }: Fixture) {
  return async function approve(
    plan: Plan = { summary: 'Round the total', steps: ['Round'], paths: ['src'] },
  ) {
    await evidence.add('plan', plan);
    await evidence.add('visible-tests', { worker: 'glm', files: [], names: ['adds'] });
    await evidence.add('hidden-tests', { worker: 'glm', files: [], names: ['adds more'] });
    const hash = (await planHash(evidence)) ?? '';
    const approval = { runId: 'run-1', approver: 'ana', planHash: hash };
    await evidence.add('plan-approval', await signer.sign(approval));
    return hash;
  };
}
