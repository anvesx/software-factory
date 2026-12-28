/** One run with every field set, and the usage routes over two such runs. */
import type { ApiRequest } from '#contracts/api/http.ts';
import type { RunCallsView, UsageView } from '#contracts/api/usage.ts';
import type { AgentCallUsage, Period, RunUsage, Usage } from '#contracts/ports/accounts/usage.ts';
import { usageRoutes } from './routes.ts';

export const NOON = new Date('2026-03-01T12:00:00Z');

/** Asks both routes. `asked` holds what the last question to the store was. */
export function usageRig() {
  const asked: { customerId?: string; period?: Period } = {};
  const deps = { usage: twoRuns(asked), customerId: 'devx', now: () => NOON };
  const [all, one] = usageRoutes({ ...deps, machineMicrosPerMonth: null });
  const ask = (query = {}, params = {}) => ({ query, params, body: undefined }) as ApiRequest;
  return {
    asked,
    get: (query = {}) => all?.handle(ask(query)) as Promise<UsageView>,
    getRun: (id: string) => one?.handle(ask({}, { id })) as Promise<RunCallsView>,
  };
}

function twoRuns(asked: object): Usage {
  const { micros, estimatedMicros, inputTokens, outputTokens, callsWithoutTokens } = runUsage();
  const cost = { micros, estimatedMicros, inputTokens, outputTokens, callsWithoutTokens };
  const call: AgentCallUsage = {
    ...cost,
    ...{ id: 'call-1', stage: 'planned', worker: 'gemini', models: ['flash'] },
    ...{ prompt: 'Write the plan', at: NOON, tookMs: 1500, failed: null },
  };
  return {
    runs: async (customerId, period) => {
      Object.assign(asked, { customerId, period });
      return [runUsage(), runUsage({ state: 'building', endedAt: null })];
    },
    byModel: async () => [{ ...cost, model: 'flash', micros: 900 }],
    byStage: async () => [{ ...cost, stage: null }],
    calls: async (customerId, id) => (customerId === 'devx' && id === 'run-1' ? [call] : null),
  };
}

/** A test names only the fields it is about. */
export function runUsage(changes: Partial<RunUsage> = {}): RunUsage {
  return {
    runId: 'run-1',
    ticketId: 'V1-1',
    repo: 'acme/shop',
    state: 'closed',
    startedAt: NOON,
    endedAt: NOON,
    filesExpected: 3,
    filesChanged: 5,
    attempts: 1,
    models: ['flash'],
    micros: 100,
    estimatedMicros: 10,
    inputTokens: 40,
    outputTokens: 4,
    callsWithoutTokens: 1,
    ...changes,
  };
}
