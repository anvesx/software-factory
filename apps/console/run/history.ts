/** What happened to the run, newest first. */
import type { RunDetail } from '#contracts/api/console.ts';
import { esc } from '../view.ts';
import { section } from './section.ts';
import { ago, STAGES } from './words.ts';

export function historyPanel(history: RunDetail['history'], now: Date): string {
  const items = history
    .toReversed()
    .map(
      ({ at, actor, stage, note }) =>
        `<li><small>${ago(at, now)}</small><span><b>${STAGES[stage].name}</b> ${esc(actor)}: ${esc(note)}</span></li>`,
    );
  const body = items.length ? `<ul class="feed">${items.join('')}</ul>` : '';
  return section('History', body || '<p class="txt">Nothing has happened yet.</p>');
}
