/** Keeps a person's highlight comments and their chat message together, once per batch. */
import { BadRequest } from '#contracts/api/http.ts';
import type { PlanSendResponse } from '#contracts/api/workspace/plan-send.ts';
import type { Plan, Remarks } from './batch.ts';
import { caught, chatText, postedText, shape, tagged } from './batch.ts';
import { isRepeat } from './repeat.ts';

export async function sendComments(
  remarks: Remarks,
  planId: string | undefined,
  sender: { id: string; email: string },
  body: unknown,
): Promise<PlanSendResponse> {
  const { planHash, batchId, comments, note } = shape(body);
  const plan = await remarks.findPlan(planId);
  const written = await caught(plan, async (copy) => {
    for (const comment of comments) {
      await remarks.addComment(copy, sender.email, remarks.newId(), { ...comment });
    }
  });
  const text = chatText(note, comments.length);
  const said = { run: plan.run, author: sender, batchId, about: planHash };
  const post = () => remarks.post({ ...said, text: postedText(text, comments) });
  const batch = { id: batchId, author: sender.email, written, text };
  if (await isRepeat(plan.evidence, batch)) {
    await post();
    return { ok: true, repeated: true };
  }
  stillOpen(plan, planHash);
  const chat = await caught(plan, (copy) => remarks.addQuestion(copy, sender.email, { text }));
  const stored = await plan.evidence.addOnce(batchId, tagged([...written, ...chat], batchId));
  if (!stored) await isRepeat(plan.evidence, batch);
  await post();
  return { ok: true, repeated: !stored };
}

function stillOpen(plan: Plan, seenHash: string) {
  if (!plan.open) throw new BadRequest('This plan is no longer waiting for an answer.');
  if (seenHash !== plan.hash) throw new BadRequest('The plan changed, look again.');
}
