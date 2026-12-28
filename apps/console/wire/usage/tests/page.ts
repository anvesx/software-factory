/** A page with the Usage screen installed, and a server that answers when the test says. */
import type { Role } from '#contracts/api/console.ts';
import { fakeWire } from '../../fake-wire.ts';
import type { Browser } from '../browser.ts';
import { installUsage } from '../install.ts';

type Asked = { path: string; answer(value: unknown): void; refuse(error: unknown): void };

export function usagePage(role: Role, hash = '') {
  const { wire, toasts, S } = fakeWire();
  wire.me = { email: 'ana@example.com', role } as NonNullable<typeof wire.me>;
  Object.assign(wire.app, { ic: () => '' });
  const asked: Asked[] = [];
  wire.api.get = (<T>(path: string) =>
    new Promise<T>((answer, refuse) => {
      asked.push({ path, answer: (value) => answer(value as T), refuse });
    })) as typeof wire.api.get;
  const seen = fakeBrowser(hash);
  installUsage(wire, seen.browser);
  const route = wire.app.routes.usage as unknown as Screen | undefined;
  /** What the design does on the first paint after someone arrives. */
  const arrive = () => {
    Object.assign(S, { enter: true });
    route?.right();
    Object.assign(S, { enter: false });
  };
  const press = (action: string, arg = '') => wire.app.DO[action]?.(arg);
  const html = () => route?.right().html ?? '';
  return { wire, S, toasts, asked, route, arrive, press, html, ...seen };
}

type Screen = { right(): { html: string } };

function fakeBrowser(hash: string) {
  const looks: ((hash: string) => void)[] = [];
  const menus: ((html: string) => string)[] = [];
  const browser: Browser = {
    hash: () => hash,
    onAddressChange: (look) => void looks.push(look),
    menu: (add) => void menus.push(add),
  };
  const goTo = (next: string) => {
    for (const look of looks) look(next);
  };
  const menu = (html: string) => menus.reduce((drawn, add) => add(drawn), html);
  return { browser, goTo, menu };
}
