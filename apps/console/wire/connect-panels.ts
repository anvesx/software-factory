/** Shows the real Pulse and GitHub connections in the Tracker and Code host panels. */
import { connectActions } from './connect/connect-actions.ts';
import { readConnections } from './connect/connecting.ts';
import { lookAgain } from './connect/look-again.ts';
import { connectPanel } from './connect/panel.ts';
import { postForm } from './connect/post-form.ts';
import { type ConnectState, notConnectedYet, type Service } from './connect/state.ts';
import { type AccountsApp, drawn, either, whenOpened } from './design-panels.ts';
import type { Wire } from './page.ts';
import { showRefusal } from './refusal.ts';
import { signInPanel } from './sign-in-panel.ts';
import { showSystem } from './systems.ts';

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
    await readConnections({ wire, state, redraw });
    if (state.view?.pickRepo && !app.S.panel) openCodeHost(app);
  };
  firstRead().catch((error: unknown) => showRefusal(wire, error));

  const isOpen = () => {
    const open = app.S.panel as { kind?: string; id?: string } | null;
    return open?.kind === 'conn' && (open.id ?? '') in SERVICE_OF;
  };
  return lookAgain({ wire, state, redraw }, isOpen);
}

function updateTiles(app: AccountsApp, { view }: ConnectState): void {
  if (!view) return;
  showSystem(app, 'signin', 'Google', true);
  showSystem(app, 'tracker', 'Pulse', view.pulse !== null);
  showSystem(app, 'code', 'GitHub', view.github !== null);
}

/** Back from signing in at GitHub, the person still has to choose a repo. */
function openCodeHost(app: AccountsApp): void {
  app.go('connectors');
  app.S.panel = { kind: 'conn', id: 'code' };
  app.paint();
}
