/** The run's title, its status in words, the buttons and the facts under them. */
import type { Action } from '#contracts/api/actions.ts';
import type { RunDetail } from '#contracts/api/console.ts';
import { esc } from '../view.ts';
import { controls } from './controls.ts';
import { ago, STATUS } from './words.ts';

export function head(run: RunDetail, allowed: Action[], now: Date): string {
  const { word, tone } = STATUS[run.status];
  const waits = run.waitingFor ? ` · waiting for ${esc(run.waitingFor.replace('-', ' '))}` : '';
  return `<div class="hrow"><span class="idtag">${esc(run.ticketId)}</span><h1>${esc(run.title)}</h1><span class="pill ${tone}"><i class="dot ${tone}"></i>${word}</span>${controls(run, allowed)}</div><div class="legend"><span class="lab">${esc(run.type)} · ${esc(run.repo)} · asked by ${esc(run.requester)}${waits}</span><i class="bar"></i><span class="lab">attempt ${esc(run.attempt)} · changed ${ago(run.updatedAt, now)}</span></div>`;
}
