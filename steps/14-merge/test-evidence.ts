/** Signed evidence that makes the merge test fixture ready for its final gate. */
import type { EvidenceKind, TestSet } from '#contracts/handoff/evidence.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { FakeSigner, MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import type { Change } from './test-world.ts';

export async function approvedRecords(change: Change, visible: TestSet, omit?: EvidenceKind) {
  const closed: string[] = [];
  const tickets = { close: async (ticket: string) => void closed.push(ticket) } as TicketSource;
  const signer = new FakeSigner();
  const evidence = new MemoryEvidence();
  const context = sampleContext({
    repo: sampleRepo({ remoteUrl: change.url }),
    evidence,
  });
  await evidence.add('plan', { summary: 's', steps: ['s'], paths: ['a.txt'] });
  await evidence.add('visible-tests', visible);
  await evidence.add('hidden-tests', visible);
  const hash = (await planHash(evidence)) ?? '';
  const who = { runId: 'run-1', approver: 'ana' };
  await evidence.add('plan-approval', await signer.sign({ ...who, planHash: hash }));
  await evidence.add('patch', change.patch);
  const passed = { runId: 'run-1', base: change.base, tree: change.patch.tree, passed: true };
  await evidence.add('verify-result', await signer.sign(passed));
  const pull = {
    number: 1,
    url: 'local/1',
    headCommit: change.commit,
    base: change.base,
    patchId: change.id,
  };
  await evidence.add('pull-request', pull);
  await evidence.add('merge-approval', await signer.sign({ ...who, patchId: change.id }));
  const index = evidence.records.findIndex((record) => record.kind === omit);
  if (index >= 0) evidence.records.splice(index, 1);
  return { context, evidence, closed, tickets, signer };
}
