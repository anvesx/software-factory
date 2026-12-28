/** The routes with stand-in ports: one Pulse, one GitHub, one store, and a list of every call. */
import type { ApiRequest, Redirect } from '#contracts/api/http.ts';
import type { Assignments } from '#contracts/ports/work/assignments.ts';
import { connectionRoutes } from '../routes.ts';
import { testServices, URL_ONE } from './test-services.ts';
import { testStore, testVault } from './test-store.ts';

type TestStore = ReturnType<typeof testStore>;

export const ann = { id: 'ann', email: 'ann@x.test', name: 'Ann', role: 'requester' as const };
export const bob = { ...ann, id: 'bob', email: 'bob@x.test' };

export function setup(organization: string | null = null) {
  const calls: unknown[][] = [];
  const clock = { now: new Date('2026-01-01T00:00:00.000Z') };
  /** Holds `ann` for any run of Ann's, and `ann org1/good` for a run on that repo. */
  const live = new Set<string>();
  const { store, saved } = testStore();
  const { pulse, github, broken } = testServices(calls);
  let secrets = 0;
  const routes = connectionRoutes({
    store,
    vault: testVault,
    pulse,
    github,
    assignments: standInAssignments(calls, saved),
    pulseUrls: [URL_ONE, 'https://pulse-uat.test'],
    origin: 'http://factory.test',
    organization,
    firstLook: async (userId) => void calls.push(['firstLook', userId]),
    hasLiveRuns: async (userId, repo) => live.has(repo ? `${userId} ${repo}` : userId),
    now: () => clock.now,
    newSecret: () => `verifier${++secrets}`,
  });
  const call = async (at: string, input: Partial<ApiRequest> = {}) => {
    const [method, path = ''] = at.split(' ');
    const full = `/api/connections${path}`;
    const route = routes.find((one) => one.method === method && one.path === full);
    if (!route) throw new Error(`no route ${at}`);
    return route.handle({ me: ann, params: {}, query: {}, body: undefined, ...input });
  };
  return { routes, call, calls, clock, live, saved, store, broken };
}

function standInAssignments(calls: unknown[][], saved: TestStore['saved']): Assignments {
  return {
    sync: notUsed,
    started: notUsed,
    refused: notUsed,
    list: async (userId) => saved.assignments.filter((one) => one.userId === userId),
    forget: async (userId) => void calls.push(['forget', userId]),
  };
}

function notUsed(): Promise<never> {
  return Promise.reject(new Error('not used'));
}

/** Starts a GitHub sign-in and returns where it sends the person, with the state it carries. */
export async function signInStart(call: ReturnType<typeof setup>['call']) {
  const there = new URL(((await call('GET /github/start')) as Redirect).url);
  return { there, state: there.searchParams.get('state') ?? '' };
}
