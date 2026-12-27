/** One run in full: its history and the newest evidence, as far as this person may see it. */
import type { Me, RunDetail, RunSummary } from '#contracts/api/console.ts';
import { ROLES } from '#contracts/api/console.ts';
import type { EvidenceLog, Patch } from '#contracts/handoff/evidence.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import type { Moment } from './timeline.ts';
import { stageViews } from './timeline.ts';

/** Hidden tests are for approvers who neither asked for the work nor shaped it. */
async function maySeeHidden(me: Me, requester: string, evidence: EvidenceLog): Promise<boolean> {
  if (ROLES.indexOf(me.role) < ROLES.indexOf('approver')) return false;
  const answers = await evidence.all('answer');
  const notes = await evidence.all('plan-note');
  const steers = await evidence.all('steer-note');
  const authors = [requester, ...[...answers, ...notes, ...steers].map((record) => record.author)];
  return !authors.some((email) => email.toLowerCase() === me.email.toLowerCase());
}

export async function detail(
  me: Me,
  summary: RunSummary,
  moments: Moment[],
  evidence: EvidenceLog,
  diffOf: (patch: Patch) => Promise<string>,
): Promise<RunDetail> {
  const patch = await evidence.latest('patch');
  const visible = (await evidence.latest('visible-tests'))?.files ?? [];
  const hidden = (await maySeeHidden(me, summary.requester, evidence))
    ? ((await evidence.latest('hidden-tests'))?.files ?? [])
    : [];
  const pull = await evidence.latest('pull-request');
  const asking = summary.state === 'needs-input' ? (moments.at(-1)?.note ?? '') : '';
  const intent = await evidence.latest('intent');
  const diagnosis = await evidence.latest('diagnosis');
  const background =
    intent && diagnosis
      ? { goal: intent.goal, outOfScope: intent.outOfScope, cause: diagnosis.cause }
      : null;
  const steerNotes = await evidence.all('steer-note');
  const readRecords = await evidence.all('steer-read');
  const readIds = new Set(readRecords.flatMap((r) => r.ids));
  const notes = steerNotes.map((note) => ({
    at: note.at,
    author: note.author,
    text: note.text,
    read: readIds.has(note.id),
  }));
  return {
    ...summary,
    stages: stageViews(moments),
    history: moments.map(({ at, actor, stage, note }) => ({ at, actor, stage, note })),
    questions: asking.split('\n').filter((line) => line.trim() !== ''),
    plan: await evidence.latest('plan'),
    background,
    planHash: await planHash(evidence),
    patchId: patch?.patchId ?? null,
    tests: [
      ...visible.map((file) => ({ ...file, set: 'visible' as const })),
      ...hidden.map((file) => ({ ...file, set: 'hidden' as const })),
    ],
    checks: (await evidence.latest('checks')) ?? [],
    findings: (await evidence.latest('review'))?.findings ?? [],
    notes,
    pullRequest: pull ? { number: pull.number, url: pull.url } : null,
    diff: patch ? await diffOf(patch) : '',
  };
}
