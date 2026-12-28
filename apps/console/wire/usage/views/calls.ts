/** The questions one run asked Gemini, each with the exact prompt. */
import type { RunCallsView } from '#contracts/api/usage.ts';
import { guard } from '../../sign-in/guard.ts';
import { htmlEscape } from '../../words/escape.ts';
import type { Stages } from '../../words/types.ts';
import type { UsageState } from '../state.ts';
import { button, said } from './html.ts';
import { stepName } from './names.ts';
import { cost, duration, moment } from './numbers.ts';

type Call = RunCallsView['calls'][number];

export function questions({ calls, callsFailed }: UsageState, stages: Stages): string {
  if (callsFailed !== null)
    return (
      `<div class="call" role="alert"><p class="txt">Could not read the questions. ${said(callsFailed)}</p>` +
      `<div class="acts">${button('uagain', 'Try again')}</div></div>`
    );
  if (calls === null) return '<div class="call"><p class="txt">Reading questions…</p></div>';
  if (calls.length === 0)
    return '<div class="call"><p class="txt">This run asked no questions.</p></div>';
  return calls.map((call) => question(call, stages)).join('');
}

function question(call: Call, stages: Stages): string {
  const facts = [
    stepName(call.stage, stages),
    `worker ${said(call.worker)}`,
    call.models.length > 0 ? `model ${said(call.models.join(', '))}` : 'no model reached',
    moment(call.at),
    guard(`took ${duration(call.tookMs)}`),
    guard(cost(call)),
  ];
  const failed = call.failed === null ? '' : `<p class="txt">Failed: ${said(call.failed)}</p>`;
  const id = htmlEscape(call.id);
  // A browser drops a line break right after <pre>, so one is added for it to drop.
  return (
    `<div class="call"><p class="txt">${facts.join(' · ')}</p>${failed}` +
    `<pre tabindex="0" data-scroll="call-${id}" aria-label="Prompt">\n${said(call.prompt)}</pre></div>`
  );
}
