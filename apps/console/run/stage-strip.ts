/** The ten stage tiles, each with its state, tries and time. */
import type { RunDetail, StageView } from '#contracts/api/console.ts';
import { esc } from '../view.ts';
import { ic } from './icons.ts';
import { STAGES, span } from './words.ts';

const WORDS = { todo: 'To do', active: 'Active', done: 'Done' };

function look(stage: StageView, run: RunDetail): string {
  if (stage.state !== 'active') return `s-${stage.state}`;
  if (run.status === 'waiting' || run.status === 'paused') return 's-wait';
  return run.status === 'failed' || run.status === 'stopped' ? 's-fail' : 's-active';
}

function tile(stage: StageView, run: RunDetail): string {
  const { name, icon } = STAGES[stage.id];
  const [num, unit] = span(stage.seconds);
  const gate = stage.id.startsWith('gate-') ? ' gate' : '';
  const tries = stage.tries === 1 ? 'try' : 'tries';
  // position:static keeps the tiles readable: the design places them by hand.
  return `<div class="tile ${look(stage, run)}${gate}" style="position:static"><span class="t-top"><span class="t-lab">${ic(icon, 13)}<b>${name}</b></span><span class="t-st"><b>${esc(stage.tries)}</b><span>${tries} · ${WORDS[stage.state]}</span></span></span><span class="t-bot"><span class="t-num">${esc(num)}</span><span class="t-unit">${unit}</span></span></div>`;
}

export const stageStrip = (run: RunDetail): string =>
  `<div id="tiles">${run.stages.map((stage) => tile(stage, run)).join('')}</div>`;
