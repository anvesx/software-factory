/** Adds the Usage page for an admin, and turns everyone else away from its address. */
import type { App, Wire } from '../page.ts';
import type { Browser } from './browser.ts';
import { pageBrowser } from './browser.ts';
import { usageRoute } from './route.ts';

const ADDRESS = '#/usage';

export type AppWithIcons = App & { ic(name: string, size?: number): string };

export function installUsage(wire: Wire, browser: Browser = pageBrowser(wire.app)): void {
  if (wire.me?.role === 'admin') open(wire, browser);
  else turnAway(wire, browser);
}

function open(wire: Wire, browser: Browser): void {
  const app = wire.app as AppWithIcons;
  app.routes.usage = usageRoute(wire);
  browser.menu((html) => withEntry(html, app));
  // The design read the address before this page existed, so it is opened here.
  if (browser.hash() === ADDRESS) app.go('usage');
  app.paint();
}

/** The entry sits after the design's own screens, before the line that ends them. */
function withEntry(html: string, app: AppWithIcons): string {
  const on = app.S.route === 'usage';
  const entry =
    `<button type="button" class="nb${on ? ' on' : ''}" data-do="nav:usage" aria-label="Usage"` +
    `${on ? ' aria-current="page"' : ''}>${app.ic('list', 16)}<span>Usage</span></button>`;
  return html.replace('<i class="sep"></i>', (line) => entry + line);
}

function turnAway({ app }: Wire, browser: Browser): void {
  const refuse = (hash: string) => {
    if (hash !== ADDRESS) return;
    app.toast('Only an admin can see usage.', 'amber', 'lock');
    app.go('live');
    app.paint();
  };
  browser.onAddressChange(refuse);
  refuse(browser.hash());
}
