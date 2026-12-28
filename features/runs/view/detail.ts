/** One run in full: its history and the newest evidence, as far as this person may see it. */
import type { Me, RunDetail, RunSummary } from '#contracts/api/console.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Patch } from '#contracts/handoff/patch.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { shownTests } from './shown-tests.ts';
import type { Moment } from './timeline.ts';
import { stageViews } from './timeline.ts';

type Read = { summary: RunSummary; moments: Moment[] };

export async function detail(
  me: Me,
  { summary, moments }: Read,
  evidence: EvidenceLog,
  diffOf: (patch: Patch) => Promise<string>,
): Promise<RunDetail> {
  const patch = await evidence.latest('patch');
  const tests = await shownTests(me, summary.requester, evidence);
  const pull = await evidence.latest('pull-request');
  const background = await backgroundOf(evidence);
  const notes = await steerNotesOf(evidence);
  return {
    ...summary,
    stages: stageViews(moments),
    history: moments.map(({ at, actor, stage, note }) => ({ at, actor, stage, note })),
    questions: openQuestions({ summary, moments }),
    plan: await evidence.latest('plan'),
    background,
    planHash: await planHash(evidence),
    patchId: patch?.patchId ?? null,
    tests,
    checks: (await evidence.latest('checks')) ?? [],
    findings: (await evidence.latest('review'))?.findings ?? [],
    notes,
    pullRequest: pull ? { number: pull.number, url: pull.url } : null,
    diff: patch ? await diffOf(patch) : '',
  };
}

async function backgroundOf(evidence: EvidenceLog): Promise<RunDetail['background']> {
  const intent = await evidence.latest('intent');
  const diagnosis = await evidence.latest('diagnosis');
  if (!intent || !diagnosis) return null;
  return { goal: intent.goal, outOfScope: intent.outOfScope, cause: diagnosis.cause };
}

async function steerNotesOf(evidence: EvidenceLog): Promise<RunDetail['notes']> {
  const notes = await evidence.all('steer-note');
  const reads = await evidence.all('steer-read');
  const readIds = new Set(reads.flatMap((r) => r.ids));
  return notes.map(({ at, author, text, id }) => ({ at, author, text, read: readIds.has(id) }));
}

/** While a run needs input, the note of its newest event holds one question per line. */
function openQuestions({ summary, moments }: Read): string[] {
  const asking = summary.state === 'needs-input' ? (moments.at(-1)?.note ?? '') : '';
  return asking.split('\n').filter((line) => line.trim() !== '');
}
