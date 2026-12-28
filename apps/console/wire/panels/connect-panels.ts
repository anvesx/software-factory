/** Shows the real Pulse and GitHub connections in the Tracker and Code host panels. */
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { connectActions } from '../connect/connect-actions.ts';
import { connectPanel } from '../connect/panel.ts';
import { postForm } from '../connect/pulse/post-form.ts';
import { readUnlessPressed } from '../connect/shared/connecting.ts';
import { lookAgain } from '../connect/shared/look-again.ts';
import type { ConnectState, Service } from '../connect/shared/state.ts';
import { notConnectedYet } from '../connect/shared/state.ts';
import type { Wire } from '../page.ts';
import { signInPanel } from '../sign-in/sign-in-panel.ts';
import { showSystem } from '../words/systems.ts';
import type { AccountsApp } from './design-panels.ts';
import { drawn, either, whenOpened } from './design-panels.ts';

const SERVICE_OF: Record<string, Service> = { tracker: 'pulse', code: 'github' };

/** Returns the look the page repeats, so that an open panel stays true. */
export function installConnections(wire: Wire, app: AccountsApp): () => Promise<void> {
  const state: ConnectState = { ...notConnectedYet(), admin: wire.me?.role === 'admin' };
  const redraw = () => {
    updateTiles(app, state);
    app.paint();
  };
  const ours = connectActions({ wire, state, redraw, postForm });
  const isService = (arg: string) => arg === 'pulse' || arg === 'github';
  Object.assign(app.DO, ours, {
    ctest: either(isService, ours.ctest, app.DO.ctest),
    cdis: either(isService, ours.cdis, app.DO.cdis),
    cdisyes: either(isService, ours.cdisyes, app.DO.cdisyes),
    cdisno: either((arg) => !arg, ours.cdisno, app.DO.cdisno),
  });

  const designPanel = app.panels.conn;
  app.panels.conn = (picked) => {
    if (picked.id === 'signin') return signInPanel(wire.me);
    const service = SERVICE_OF[picked.id ?? ''];
    return service ? connectPanel(service, state) : drawn(designPanel, picked);
  };
  whenOpened(app, (id) => id in SERVICE_OF, ours.connections);

  const firstRead = async () => {
    await readUnlessPressed({ wire, state, redraw });
    if (state.view && choosesFirstRepo(state.view) && !app.S.panel) openCodeHost(app);
  };
  void firstRead();

  return lookAgain({ wire, state, redraw }, () => openService(app));
}

function updateTiles(app: AccountsApp, { view }: ConnectState): void {
  if (!view) return;
  showSystem(app, 'signin', 'Google', true);
  showSystem(app, 'tracker', 'Pulse', view.pulse !== null);
  showSystem(app, 'code', 'GitHub', view.repos.length > 0);
}

/** Back from signing in at GitHub, the person still has to choose a repo. */
const choosesFirstRepo = (view: ConnectionsView) => view.canAddRepos && view.repos.length === 0;

function openCodeHost(app: AccountsApp): void {
  app.go('connectors');
  app.S.panel = { kind: 'conn', id: 'code' };
  app.paint();
}

function openService(app: AccountsApp): Service | null {
  const open = app.S.panel as { kind?: string; id?: string } | null;
  return open?.kind === 'conn' ? (SERVICE_OF[open.id ?? ''] ?? null) : null;
}
