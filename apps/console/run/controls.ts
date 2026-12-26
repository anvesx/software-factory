/** Pause, resume and stop: shown only when the person may and the run can take it. */
import type { Action } from '#contracts/api/actions.ts';
import type { RunDetail } from '#contracts/api/console.ts';
import { esc } from '../view.ts';
import { type IconName, ic } from './icons.ts';

const FINISHED = ['done', 'failed', 'stopped'];
/** A run in one of these has already left the line, so it cannot be paused. */
const ASIDE = ['needs-input', 'paused', 'pr-pending'];

export function controls(run: RunDetail, allowed: Action[]): string {
  if (FINISHED.includes(run.status)) return '';
  const button = (act: IconName | 'resume', label: string, cls: string, icon: IconName) =>
    `<button type="button" class="btn ${cls}" data-do="${act}" data-run="${esc(run.id)}">${ic(icon, 13)}${label}</button>`;
  const out: string[] = [];
  // Resuming needs the same permission as pausing: see docs/api.md.
  if (allowed.includes('pause')) {
    if (run.state === 'paused') out.push(button('resume', 'Resume', 'pri', 'play'));
    else if (!ASIDE.includes(run.state)) out.push(button('pause', 'Pause', '', 'pause'));
  }
  if (allowed.includes('stop')) out.push(button('stop', 'Stop', 'hot', 'stop'));
  return out.join('');
}
