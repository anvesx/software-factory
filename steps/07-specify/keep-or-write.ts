/** Test writers cost money, so a step that starts again keeps the tests it already saved. */
import type { EvidenceLog, SavedTests, TestSet } from '#contracts/handoff/evidence.ts';

type Kind = 'visible-tests' | 'hidden-tests';

export async function keepOrWrite(
  evidence: EvidenceLog,
  kind: Kind,
  write: () => Promise<TestSet>,
): Promise<SavedTests> {
  // Counted, not compared: a plan sent back may return word for word and still needs new tests.
  const forPlan = (await evidence.all('plan')).length;
  const saved = await evidence.latest(kind);
  if (saved?.forPlan === forPlan) return saved;
  const written = { ...(await write()), forPlan };
  await evidence.add(kind, written);
  return written;
}
