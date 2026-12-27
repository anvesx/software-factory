/** Collects what a run knows about its plan, and writes it as one Markdown text. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import { planText } from '#packages/plan-text/plan-text.ts';

/** Call it only when the plan and both sets of tests are there. */
export async function planFile(
  ticketId: string,
  title: string,
  evidence: EvidenceLog,
): Promise<string> {
  const [intent, diagnosis, plan, visible, hidden] = await Promise.all([
    evidence.latest('intent'),
    evidence.latest('diagnosis'),
    evidence.latest('plan'),
    evidence.latest('visible-tests'),
    evidence.latest('hidden-tests'),
  ]);
  if (!plan || !visible || !hidden) throw new Error('the plan is not complete');
  return planText({
    ...{ ticketId, title, plan, visible: visible.files },
    goal: intent?.goal ?? '',
    outOfScope: intent?.outOfScope ?? [],
    cause: diagnosis?.cause ?? '',
    hiddenCount: hidden.files.length,
  });
}
