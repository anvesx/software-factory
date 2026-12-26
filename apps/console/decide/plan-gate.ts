/** A plan to approve or send back: what will be built, where, and the tests that will judge it. */
import type { RunDetail } from '#contracts/api/console.ts';
import { type AppState, esc } from '../view.ts';
import { approval, gateCard } from './gate-card.ts';

const items = (texts: string[]): string => texts.map((text) => `<li>${esc(text)}</li>`).join('');

function testFile(file: RunDetail['tests'][number]): string {
  const note = file.set === 'hidden' ? ' · the builder never sees this' : '';
  return (
    `<div class="sec"><div class="lab">${esc(file.path)}${note}</div>` +
    `<pre class="txt">${esc(file.content)}</pre></div>`
  );
}

function sendBack(state: AppState, run: RunDetail): string {
  if (!run.planHash || !state.allowed.includes('send-back')) return '';
  return (
    '<div class="sec"><label class="lab" for="note">Note for the Planner</label>' +
    '<textarea class="note" id="note" placeholder="Say what to change."></textarea>' +
    '<div class="acts"><button type="button" class="btn" data-do="send-back" data-text="note"' +
    ` data-run="${esc(run.id)}" data-value="${esc(run.planHash)}">Send back</button></div></div>`
  );
}

export function planGate(state: AppState, run: RunDetail): string {
  const plan = run.plan;
  if (!plan) return '';
  const approve = {
    action: 'approve-plan',
    value: run.planHash,
    label: 'Approve this plan',
  } as const;
  const body =
    `<p>${esc(plan.summary)}</p><ol class="steps">${items(plan.steps)}</ol>` +
    `<div class="lab">Paths</div><ul class="steps">${items(plan.paths)}</ul>` +
    run.tests.map(testFile).join('') +
    approval(state, run, approve) +
    sendBack(state, run);
  return gateCard('plan gate', run.title, body);
}
