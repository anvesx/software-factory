/** What a viewer sees on the Connectors screen. The server lets a requester or higher connect accounts. */
import { words } from '../connect/shared/pieces.ts';
import { signInPanel } from '../sign-in/sign-in-panel.ts';
import { showSystem } from '../words/systems.ts';
import type { AccountsApp, Drawn } from './design-panels.ts';
import { drawn } from './design-panels.ts';

type Person = { email: string; role: string };

const PANELS: Record<string, Drawn> = {
  tracker: { icon: 'inbox', title: 'Tracker', tag: 'Pulse', body: '' },
  code: { icon: 'code', title: 'Code host', tag: 'GitHub', body: '' },
};
const WHY = words(
  'Your role is viewer, so you cannot connect accounts. An admin can make you a requester.',
);

export function installViewerPanels(app: AccountsApp, me: Person): void {
  showSystem(app, 'signin', 'Google', true);
  showSystem(app, 'tracker', 'Pulse', false);
  showSystem(app, 'code', 'GitHub', false);
  const designPanel = app.panels.conn;
  app.panels.conn = (picked) => {
    if (picked.id === 'signin') return signInPanel(me);
    const panel = PANELS[picked.id ?? ''];
    return panel ? { ...panel, body: WHY } : drawn(designPanel, picked);
  };
  app.paint();
}
