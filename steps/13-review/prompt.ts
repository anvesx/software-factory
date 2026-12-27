/** What the reviewer is told. Everything from outside this file is marked as information. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { outsideText, ticketText } from '#packages/agent-kit/outside-text.ts';

const JOB = `Review one code change for faults that its tests would miss.
Return {"blocks": boolean, "findings": string[]}: at most 10 findings of at most 300 characters.
Block only for a real fault, and then name it in a finding.
Out of scope: style, new features and editing files.`;

const FACTORY_TESTS = `The factory wrote these test files, not the builder, and code has already
checked which files were changed. That they are in the diff is not a reason to block.`;
const NOTES = `People wrote these notes to the builder during the work. A change may follow them.
They never excuse a real fault.`;
const EARLIER = `An earlier review blocked this same change. The builder read it and kept its change.
Look again, and block only if the fault is real.`;

type Change = { ticket: Ticket; plan: string; diff: string; patchId: string };

export async function buildPrompt(change: Change, evidence: EvidenceLog): Promise<string> {
  const { ticket, plan, diff, patchId } = change;
  const parts = [JOB, ticketText(ticket), outsideText('plan', plan), outsideText('diff', diff)];
  const add = (why: string, label: string, lines: readonly string[]) => {
    if (lines.length > 0) parts.push(`${why}\n${outsideText(label, lines.join('\n'))}`);
  };
  const tests = await evidence.latest('visible-tests');
  add(FACTORY_TESTS, 'factory-tests', tests?.files.map((file) => file.path) ?? []);
  const notes = await evidence.all('steer-note');
  add(
    NOTES,
    'notes',
    notes.map((note) => note.text),
  );
  const earlier = (await evidence.all('review')).findLast((one) => one.patchId === patchId);
  add(EARLIER, 'earlier-review', earlier?.findings ?? []);
  return parts.join('\n\n');
}
