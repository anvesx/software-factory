/** Cost and tokens by model and by step. */
import type { UsageView } from '#contracts/api/usage.ts';
import type { Cost } from '#contracts/ports/accounts/usage.ts';
import type { Stages } from '../../words/types.ts';
import { cell, numberCell, said, section, table } from './html.ts';
import { stepName } from './names.ts';
import { cost, tokens } from './numbers.ts';

type Named = Cost & { name: string };

export function spending({ models, stages: spent }: UsageView, stages: Stages): string {
  const named = models.map((one) => ({ ...one, name: one.model }));
  return (
    costTable('Cost by model', 'Model', named) +
    costTable('Cost by step', 'Step', steps(spent, stages))
  );
}

/** Several states of a run share one step name, so their rows are added together. */
function steps(spent: UsageView['stages'], stages: Stages): Named[] {
  const sums = new Map<string, Named>();
  for (const one of spent) {
    const name = stepName(one.stage, stages);
    sums.set(name, { ...added(sums.get(name), one), name });
  }
  return [...sums.values()].sort((a, b) => b.micros - a.micros);
}

function added(sum: Cost | undefined, one: Cost): Cost {
  if (!sum) return one;
  return {
    micros: sum.micros + one.micros,
    estimatedMicros: sum.estimatedMicros + one.estimatedMicros,
    inputTokens: sum.inputTokens + one.inputTokens,
    outputTokens: sum.outputTokens + one.outputTokens,
    callsWithoutTokens: sum.callsWithoutTokens + one.callsWithoutTokens,
  };
}

function costTable(title: string, first: string, rows: readonly Named[]): string {
  if (rows.length === 0)
    return section(title, '<p class="txt">No Gemini calls in this period.</p>');
  const numbers = ['Cost', 'Input tokens', 'Output tokens'];
  const columns = [{ title: first }, ...numbers.map((one) => ({ title: one, isNumber: true }))];
  return section(title, table(title, columns, rows.map(row).join('')));
}

const row = (one: Named) =>
  `<tr>${cell(said(one.name))}${numberCell(cost(one))}` +
  `${numberCell(tokens(one.inputTokens, one))}${numberCell(tokens(one.outputTokens, one))}</tr>`;
