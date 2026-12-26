/** The frame of the design's decision panel, and the approval button inside it. */
import type { RunDetail } from '#contracts/api/console.ts';
import { type AppState, esc } from '../view.ts';

export const gateCard = (gate: string, heading: string, body: string): string =>
  `<div class="glass gatecard"><div class="lab">Needs a person · ${gate}</div>` +
  `<h2>${esc(heading)}</h2>${body}</div>`;

type Approval = { action: 'approve-plan' | 'approve-merge'; value: string | null; label: string };

export function approval(state: AppState, run: RunDetail, ask: Approval): string {
  // Without the value the server cannot tell what was approved, so there is nothing to press.
  if (!ask.value || !state.allowed.includes(ask.action)) return '';
  if (state.me?.email.toLowerCase() === run.requester.toLowerCase()) {
    return '<p class="why">Someone else must approve this</p>';
  }
  return (
    `<div class="acts"><button type="button" class="btn warm big" data-do="${ask.action}"` +
    ` data-run="${esc(run.id)}" data-value="${esc(ask.value)}">${ask.label}</button></div>`
  );
}
