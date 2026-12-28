/** Builds safe call summaries without carrying a prompt or failure message. */

import type { Action } from '#contracts/api/actions.ts';
import type { ConsoleStage, Me } from '#contracts/api/console.ts';
import type { TraceCall } from '#contracts/api/trace.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { AgentCallUsage } from '#contracts/ports/accounts/usage.ts';
import { maySeeHidden } from '../view/shown-tests.ts';
import { STAGE_OF } from '../view/stages.ts';

export type Viewer = {
  me: Me;
  requester: string;
  allows: (role: Me['role'], action: Action) => boolean;
};

export async function callsFor(
  viewer: Viewer,
  evidence: EvidenceLog,
  calls: AgentCallUsage[],
): Promise<Map<ConsoleStage, TraceCall[]>> {
  const shown = new Map<ConsoleStage, TraceCall[]>();
  for (const call of calls) {
    if (call.stage === 'plan-talk') continue;
    const stage = STAGE_OF[call.stage];
    const prompt = (await mayReadPrompt(viewer, evidence, call.stage)) ? 'readable' : 'hidden';
    const saved = shown.get(stage) ?? [];
    saved.push({
      id: call.id,
      worker: call.worker,
      models: call.models,
      at: call.at.toISOString(),
      tookMs: call.tookMs,
      failed: call.failed !== null,
      inputTokens: tokens(call.inputTokens, call.callsWithoutTokens),
      outputTokens: tokens(call.outputTokens, call.callsWithoutTokens),
      prompt,
    });
    shown.set(stage, saved);
  }
  return shown;
}

export async function mayReadPrompt(
  { me, requester, allows }: Viewer,
  evidence: EvidenceLog,
  stage: AgentCallUsage['stage'],
): Promise<boolean> {
  return (
    allows(me.role, 'see-usage') &&
    (stage !== 'planned' || (await maySeeHidden(me, requester, evidence)))
  );
}

function tokens(value: number, missing: number): number | null {
  return missing > 0 ? null : value;
}
