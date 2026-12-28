/** The runs of the period, one row each. A row opens to the questions the run asked. */
import type { UsageView } from '#contracts/api/usage.ts';
import { htmlEscape } from '../../words/escape.ts';
import type { Stages } from '../../words/types.ts';
import type { UsageState } from '../state.ts';
import { questions } from './calls.ts';
import { cell, numberCell, said, section, table } from './html.ts';
import { STATE_WORDS } from './names.ts';
import { cost, duration, NOT_RECORDED, tokens } from './numbers.ts';

type Run = UsageView['runs'][number];

const NUMBERS = ['Attempts', 'Tokens', 'Cost', 'Time taken'];
const COLUMNS = [
  ...['Ticket', 'State', 'Files'].map((title) => ({ title })),
  ...NUMBERS.map((title) => ({ title, isNumber: true })),
];

export function runs(view: UsageView, state: UsageState, stages: Stages): string {
  if (view.runs.length === 0)
    return section('Runs', '<p class="txt">No runs started in this period.</p>');
  const rows = view.runs.map((run) => {
    const open = run.runId === state.open;
    return row(run, open) + (open ? opened(state, stages) : '');
  });
  return section('Runs', table('Runs', COLUMNS, rows.join('')));
}

function row(run: Run, open: boolean): string {
  const ticket =
    `<button type="button" class="btn" data-do="urun:${htmlEscape(run.runId)}" ` +
    `aria-expanded="${open}">${said(run.ticketId)}</button>`;
  return (
    `<tr>${cell(ticket)}${cell(STATE_WORDS[run.state])}${cell(files(run))}` +
    `${numberCell(String(run.attempts))}${numberCell(tokensOf(run))}` +
    `${numberCell(costOf(run))}${numberCell(taken(run))}</tr>`
  );
}

const tokensOf = (run: Run) =>
  hasNoCalls(run) ? NOT_RECORDED : tokens(run.inputTokens + run.outputTokens, run);

/** True for runs from before calls were saved, and for runs that ended before the first one. */
const hasNoCalls = (run: Run) =>
  run.micros + run.inputTokens + run.outputTokens + run.callsWithoutTokens === 0;

const costOf = (run: Run) => (hasNoCalls(run) ? NOT_RECORDED : cost(run));

function files({ filesExpected, filesChanged }: Run): string {
  const part = (count: number | null, word: string) =>
    count === null ? `${word} not known yet` : `${count} ${word}`;
  return `${part(filesExpected, 'expected')}, ${part(filesChanged, 'changed')}`;
}

function taken({ startedAt, endedAt }: Run): string {
  if (endedAt === null) return 'Not finished';
  return duration(Date.parse(endedAt) - Date.parse(startedAt));
}

const opened = (state: UsageState, stages: Stages) =>
  `<tr><td class="opened" colspan="${COLUMNS.length}">${questions(state, stages)}</td></tr>`;
