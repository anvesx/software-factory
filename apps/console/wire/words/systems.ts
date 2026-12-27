/** Tells the design's Connectors screen whether a system is connected. */
import type { AccountsApp } from '../panels/design-panels.ts';

export function showSystem(
  app: AccountsApp,
  id: string,
  product: string,
  connected: boolean,
): void {
  const status = connected ? 'ok' : 'off';
  // The Connectors page only counts systems marked core when it says whether the factory can take tickets.
  Object.assign(app.conn(id) ?? {}, {
    product,
    short: product,
    status,
    rate: 0,
    note: null,
    core: true,
  });
}
