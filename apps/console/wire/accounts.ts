/** Shows real accounts in the Tracker, Code host and role panels. Every other panel stays the design's. */
import { installConnections } from './connect-panels.ts';
import { type AccountsApp, drawn, whenOpened } from './design-panels.ts';
import type { Wire } from './page.ts';
import { peoplePanel } from './people/panel.ts';
import { peopleActions } from './people/people-actions.ts';
import { noPeopleYet } from './people/state.ts';
import { installViewerPanels } from './viewer-panels.ts';

/** Returns the look the page repeats, so that an open panel stays true. */
export function installAccounts(wire: Wire): () => Promise<void> {
  const app = wire.app as AccountsApp;
  if (wire.me?.role === 'viewer') {
    installViewerPanels(app, wire.me);
    return async () => undefined;
  }
  const lookAgain = installConnections(wire, app);
  if (wire.me?.role === 'admin') installPeople(wire, app);
  return lookAgain;
}

function installPeople(wire: Wire, app: AccountsApp): void {
  const state = noPeopleYet();
  const ours = peopleActions({ wire, state, redraw: () => app.paint() });
  Object.assign(app.DO, ours);
  const isRole = (id: string) => app.D.roles.some((role) => role.id === id);
  const designPanel = app.panels.who;
  app.panels.who = (picked) =>
    isRole(picked.id ?? '')
      ? { icon: 'group', title: 'People', tag: 'Access', body: peoplePanel(state) }
      : drawn(designPanel, picked);
  whenOpened(app, isRole, ours.people);
  ours.people?.('');
}
