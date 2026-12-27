/** Helper for accounts.test.ts and accounts-panels.test.ts */
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { Role } from '#contracts/api/console.ts';
import { fakeWire, settled } from '../fake-wire.ts';
import type { Wire } from '../page.ts';
import type { AccountsApp, Drawn } from '../panels/design-panels.ts';
import { installAccounts } from './accounts.ts';

type Shown = Partial<{ core: boolean; rate: number; note: string }>;
type Conn = Record<'id' | 'product' | 'status', string> & Shown;
export interface PageResult {
  wire: Wire;
  app: AccountsApp;
  asked: string[];
  sent: Array<{ path: string; body?: unknown }>;
  pressed: string[];
  conns: Conn[];
  panel: (kind: string, id: string) => Drawn | undefined;
  server: { connections: Partial<ConnectionsView>; down: boolean };
  lookAgain: () => Promise<void>;
}

export const NOTHING: ConnectionsView = {
  ...{ pulse: null, github: null, gitHubApp: 'ready', pickRepo: false },
  ...{ pulseUrls: ['https://pulse.test'], assignments: [] },
};
export const PULSE = {
  ...{ url: 'https://pulse.test', projectId: 'p1', projectName: 'Greetings' },
  ...{ personId: 'ana', personName: 'Ana' },
};
export const ANA = {
  ...{ id: 'u1', email: 'ana@example.com', name: 'Ana', role: 'admin', active: true },
  ...{ createdAt: '2026-01-01T00:00:00Z', lastSignInAt: null },
};

export { settled } from '../fake-wire.ts';

export async function page(
  role: Role,
  connections: Partial<ConnectionsView> = {},
): Promise<PageResult> {
  const server = { connections, down: false };
  const { wire, sent } = fakeWire();
  const asked: string[] = [];
  const pressed: string[] = [];
  wire.me = { email: 'ana@example.com', role } as NonNullable<typeof wire.me>;
  wire.api.get = (async (path: string) => {
    asked.push(path);
    if (path === '/api/people') return { people: [ANA] };
    if (path === '/api/connections/github/repos')
      return { repos: [], installUrl: 'https://github.com/x' };
    if (server.down) throw new Error('no answer');
    return { ...NOTHING, ...server.connections };
  }) as typeof wire.api.get;
  const old = { status: 'warn', rate: 9, note: 'old' };
  const conns: PageResult['conns'] = [
    { id: 'tracker', product: 'Linear', ...old },
    { id: 'code', product: 'GitHub', ...old },
    { id: 'chat', product: 'GitHub', ...old },
  ];
  const design =
    (name: string) =>
    ({ id }: { id?: string }) => ({
      ...{ icon: 'x', title: `the design's ${name} ${id}`, tag: '', body: '' },
    });
  const app = wire.app as AccountsApp;
  Object.assign(app, {
    conn: (id: string) => conns.find((one) => one.id === id),
    panels: { conn: design('system'), who: design('access'), run: design('run') },
    D: { roles: [{ id: 'admin' }, { id: 'viewer' }] },
  });
  for (const name of ['ctest', 'cdis', 'cdisyes', 'cdisno'])
    app.DO[name] = (id) => void pressed.push(`${name} ${id}`);
  const lookAgain = installAccounts(wire);
  await settled();
  await settled();
  const panel = (kind: string, id: string) => app.panels[kind]?.({ kind, id });
  return { wire, app, asked, sent, pressed, conns, panel, server, lookAgain };
}
