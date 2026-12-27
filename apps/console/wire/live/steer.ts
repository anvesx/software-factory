/** Sends what is typed in the bar: to the question the factory asked, or to the builder. */

import type { RunSummary } from '#contracts/api/console.ts';
import type { Wire } from '../page.ts';
import { answer, putBack } from '../panels/other-actions.ts';
import { send } from '../runs/run-actions.ts';

export const OVER = ['done', 'failed', 'stopped'];
const AFTER_BUILD = ['verify', 'review', 'gate-merge', 'merge', 'watch'];

/** Only the builder reads notes, so say when it will. */
function whenRead({ stage, status }: RunSummary): string {
  if (stage === 'build' && status !== 'paused') return 'The builder is told now.';
  if (AFTER_BUILD.includes(stage)) return 'The builder reads it if the work comes back.';
  const starts = 'The builder reads it when it starts.';
  return stage === 'gate-plan' ? `${starts} To change the plan, comment on the plan page.` : starts;
}

export async function speak(wire: Wire, text: string): Promise<void> {
  const run = wire.app.cur();
  if (run?.summary.waitingFor === 'answer') return answer(wire, text);
  if (!run || OVER.includes(run.summary.status)) {
    putBack(wire, text);
    const why = run ? 'This run is over' : 'No run is open';
    wire.app.toast(`${why}, so nothing was sent. Your words are still in the bar.`, 'amber', 'bot');
    return;
  }
  const done = `${run.id} has your note. ${whenRead(run.summary)}`;
  const path = `/api/runs/${run.serverId}/steer`;
  if (!(await send(wire, { path, body: { text }, done }))) putBack(wire, text);
}
