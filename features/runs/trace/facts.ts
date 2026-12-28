/** Reads only allow-listed evidence before assigning it to trace cards. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import { fact } from './fact.ts';
import { stageFacts } from './stage-facts.ts';

export async function factsFor(evidence: EvidenceLog) {
  const [intent, diagnosis, plan, checks, review, pull, merge, approval, note, feedback] =
    await Promise.all([
      evidence.latest('intent'),
      evidence.latest('diagnosis'),
      evidence.latest('plan'),
      evidence.latest('checks'),
      evidence.latest('review'),
      evidence.latest('pull-request'),
      evidence.latest('merge'),
      evidence.latest('plan-approval'),
      evidence.latest('plan-note'),
      evidence.latest('feedback'),
    ]);
  return stageFacts({
    intent,
    diagnosis,
    plan,
    checks,
    review,
    'pull-request': pull,
    merge,
    'plan-approval': approval,
    'plan-note': note,
    feedback,
  });
}

export async function contextFor(evidence: EvidenceLog, repo: string) {
  const [diagnosis, plan] = await Promise.all([
    evidence.latest('diagnosis'),
    evidence.latest('plan'),
  ]);
  return {
    spec: [fact('repo', repo), fact('diagnosis files', diagnosis?.files)],
    build: [fact('plan paths', plan?.paths)],
  };
}
