/** The top of the screen: what was solved, what it cost, and the machine. */
import type { UsageView } from '#contracts/api/usage.ts';
import { guard } from '../../sign-in/guard.ts';
import { section } from './html.ts';
import { cost, money, NOT_KNOWN, tokens } from './numbers.ts';

export function summary(view: UsageView): string {
  const tiles = [
    tile('Tickets solved', String(view.solved), `of ${view.started} started`),
    tile('Success rate', rate(view.successRate), `${view.notSolved} not solved`),
    tile('Cost per solved ticket', perSolved(view), ''),
    tile('Total Gemini cost', cost(view.total), tokenLine(view)),
  ];
  return `<div class="cards">${tiles.join('')}</div>${machine(view.machineMicrosPerMonth)}${marks(view)}`;
}

const tile = (name: string, figure: string, more: string) =>
  `<div class="card"><div class="lab">${name}</div><b>${guard(figure)}</b>` +
  `${more && `<small>${guard(more)}</small>`}</div>`;

const rate = (part: number | null) => (part === null ? NOT_KNOWN : `${Math.round(part * 100)}%`);

function perSolved({ microsPerSolved, total }: UsageView): string {
  if (microsPerSolved === null) return NOT_KNOWN;
  return cost({ ...total, micros: microsPerSolved });
}

const tokenLine = ({ total }: UsageView) =>
  `Tokens: ${tokens(total.inputTokens, total)} in, ${tokens(total.outputTokens, total)} out`;

function machine(micros: number | null): string {
  const words =
    micros === null
      ? 'Not set. Add MACHINE_COST_USD_PER_MONTH to factory.env.'
      : `${money(micros)} a month`;
  return section('Machine cost per month', `<p class="txt">${guard(words)}</p>`);
}

/** Says what `about` and `at least` mean, only when one of them is on screen. */
function marks({ total }: UsageView): string {
  const about =
    total.estimatedMicros > 0
      ? '“About” marks a cost that includes money set aside for a call that never settled. '
      : '';
  const atLeast =
    total.callsWithoutTokens > 0 ? '“At least” marks tokens some calls did not report.' : '';
  return about || atLeast ? `<p class="txt">${about}${atLeast}</p>` : '';
}
