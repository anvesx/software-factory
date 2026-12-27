/** The people whose words changed a run's work. They may not approve it or read its hidden tests. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';

export type Shaper = { author: string; how: string };

export async function shapedBy(evidence: EvidenceLog): Promise<Shaper[]> {
  const answers = await evidence.all('answer');
  const notes = await evidence.all('plan-note');
  const steers = await evidence.all('steer-note');
  return [
    ...saidBy(answers, 'You answered a question on this run.'),
    ...saidBy(notes, 'You sent the plan back on this run.'),
    ...saidBy(steers, 'You steered the work on this run.'),
    ...saidBy(await usedRemarks(evidence), 'Your remarks changed the plan of this run.'),
  ];
}

function saidBy(records: { author: string | null }[], how: string): Shaper[] {
  // The agent speaks with no author, and it approves nothing.
  return records.flatMap(({ author }) => (author === null ? [] : [{ author, how }]));
}

/** The planner reads the remarks on a plan only once someone sends that plan back. */
async function usedRemarks(evidence: EvidenceLog) {
  const replaced = new Set((await evidence.all('plan-note')).map((note) => note.planHash));
  const comments = await evidence.all('plan-comment');
  const chat = await evidence.all('plan-chat');
  return [...comments, ...chat].filter((remark) => replaced.has(remark.planHash));
}

export function samePerson(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}
