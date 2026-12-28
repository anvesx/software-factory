/** The whole Usage screen: the period, then what the server said for it. */
import type { Stages } from '../../words/types.ts';
import type { UsageState } from '../state.ts';
import { PERIODS } from '../state.ts';
import { button, said } from './html.ts';
import { runs } from './runs.ts';
import { summary } from './summary.ts';
import { spending } from './tables.ts';

export function usageScreen(state: UsageState, stages: Stages): string {
  return `<div class="usage">${periods(state.days)}${body(state, stages)}</div>`;
}

function periods(chosen: number): string {
  const buttons = PERIODS.map((days) => {
    const on = days === chosen;
    return (
      `<button type="button" class="btn${on ? ' pri' : ''}" data-do="udays:${days}" ` +
      `aria-pressed="${on}">${days} days</button>`
    );
  });
  return `<div class="acts" role="group" aria-label="Period">${buttons.join('')}</div>`;
}

function body(state: UsageState, stages: Stages): string {
  const { view, failed } = state;
  const trouble =
    failed === null
      ? ''
      : `<div role="alert"><p class="txt">Could not read usage. ${said(failed)}</p>` +
        `<div class="acts">${button('uretry', 'Try again')}</div></div>`;
  if (view === null) return trouble || '<p class="txt" role="status">Reading usage…</p>';
  return trouble + summary(view) + spending(view, stages) + runs(view, state, stages);
}
