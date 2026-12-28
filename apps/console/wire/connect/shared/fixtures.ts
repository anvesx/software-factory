/** Connections for the panel's tests, and a page that remembers what was asked and sent. */
import type { ConnectionsView, ReposView } from '#contracts/api/connections.ts';
import type { Refusal } from '../../accounts/api.ts';
import { fakeWire } from '../../fake-wire.ts';
import { connectActions } from '../connect-actions.ts';
import { notConnectedYet } from './state.ts';

export const URL_ONE = 'https://pulse.example.com';
export const PULSE = {
  ...{ url: URL_ONE, projectId: 'p1', projectName: 'Factory' },
  ...{ personId: 'u1', personName: 'Ana Rao' },
};
export const GITHUB = {
  installationId: 7,
  repositoryId: 42,
  owner: 'acme',
  repo: 'shop',
  parentBranch: 'main',
};
export const REPOS: ReposView = {
  repos: [
    { ...GITHUB, problem: null },
    { ...GITHUB, repositoryId: 43, repo: 'old', problem: 'It is archived.' },
  ],
  installUrl: 'https://github.com/apps/factory/installations/new',
};

const POSTED: Record<string, unknown> = {
  '/api/connections/pulse/projects': { projects: [{ id: 'p1', name: 'Factory' }] },
  '/api/connections/pulse/people': { people: [{ id: 'u1', name: 'Ana Rao' }] },
  '/api/connections/pulse/test': { ok: true, note: 'Pulse answered.' },
  '/api/connections/github/test': { ok: false, note: 'Connect GitHub again.' },
};

/** The panel's buttons, against a server that answers with `view`. `refusal` meets every post, `unread` every read. */
export function connectPage(view = connections(), refusal?: Refusal, unread?: Refusal) {
  const { wire, toasts } = fakeWire();
  const state = notConnectedYet();
  const boxes: Record<string, { value: string }> = {};
  const asked: string[] = [];
  const sent: { path: string; body?: unknown }[] = [];
  const forms: { action: string; manifest: string }[] = [];
  /** A test puts a slow server's wait here. */
  const slow = { until: Promise.resolve() };
  const answers: Record<string, unknown> = {
    '/api/connections': view,
    '/api/connections/github/repos': REPOS,
    '/api/connections/github/app-form': { action: 'https://github.com/x', manifest: '{}' },
  };
  Object.assign(wire.app, { $: (id: string) => boxes[id] ?? null });
  Object.assign(wire.api, {
    get: async (path: string) => {
      asked.push(path);
      await slow.until;
      if (unread) throw unread;
      return answers[path];
    },
    post: async (path: string, body?: unknown) => {
      sent.push({ path, ...(body !== undefined && { body }) });
      if (refusal) throw refusal;
      return POSTED[path] ?? {};
    },
  });
  const drawn = { times: 0 };
  const redraw = () => {
    drawn.times += 1;
  };
  const actions = connectActions({ wire, state, redraw, postForm: (form) => forms.push(form) });
  const press = (name: string, arg = '') => actions[name]?.(arg);
  return { wire, state, boxes, asked, sent, forms, toasts, drawn, press, slow };
}

export function connections(changes: Partial<ConnectionsView> = {}): ConnectionsView {
  return {
    ...{ pulse: null, repos: [], gitHubApp: 'ready', canAddRepos: false },
    ...{ pulseUrls: [URL_ONE], assignments: [], ...changes },
  };
}
