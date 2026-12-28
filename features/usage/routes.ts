/** Routes for the usage page: what the factory solved and what it cost. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { RunCallsView, UsageDays, UsageView } from '#contracts/api/usage.ts';
import { USAGE_DAYS } from '#contracts/api/usage.ts';
import type { AgentCallUsage, RunUsage, Usage } from '#contracts/ports/accounts/usage.ts';
import { microsPerSolved, notSolved, solved, successRate, sumCosts } from './usage-sums.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

type Deps = {
  usage: Usage;
  customerId: string;
  now: () => Date;
  machineMicrosPerMonth: number | null;
};

export function usageRoutes(deps: Deps): ApiRoute[] {
  return [usageRoute(deps), runCallsRoute(deps)];
}

function usageRoute({ usage, customerId, now, machineMicrosPerMonth }: Deps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/usage',
    needs: 'see-usage',
    handle: async ({ query }) => {
      const days = daysFrom(query.days);
      const to = now();
      const period = { from: new Date(to.getTime() - days * DAY_MS), to };
      const [runs, models, stages] = await Promise.all([
        usage.runs(customerId, period),
        usage.byModel(period),
        usage.byStage(period),
      ]);
      const costs = { total: sumCosts(models), machineMicrosPerMonth, models, stages };
      return { days, ...resultsOf(runs), ...costs, runs: runs.map(sentRun) } satisfies UsageView;
    },
  };
}

function daysFrom(written = '30'): UsageDays {
  const days = USAGE_DAYS.find((choice) => String(choice) === written);
  if (!days) throw new BadRequest(`days must be one of ${USAGE_DAYS.join(', ')}`);
  return days;
}

function resultsOf(runs: RunUsage[]) {
  return {
    started: runs.length,
    solved: solved(runs),
    notSolved: notSolved(runs),
    successRate: successRate(runs),
    microsPerSolved: microsPerSolved(runs),
  };
}

function sentRun(run: RunUsage): UsageView['runs'][number] {
  const endedAt = run.endedAt?.toISOString() ?? null;
  return { ...run, startedAt: run.startedAt.toISOString(), endedAt };
}

function runCallsRoute({ usage, customerId }: Deps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/usage/runs/:id',
    needs: 'see-usage',
    handle: async ({ params }) => {
      const calls = await usage.calls(customerId, params.id ?? '');
      if (!calls) throw new NotFound('There is no such run');
      return { calls: calls.map(sentCall) } satisfies RunCallsView;
    },
  };
}

function sentCall(call: AgentCallUsage): RunCallsView['calls'][number] {
  return { ...call, at: call.at.toISOString() };
}
