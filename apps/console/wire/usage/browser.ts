/** What the Usage page needs from the real browser, kept apart so tests can stand in for it. */
import type { App } from '../page.ts';
import { filterWrites } from '../seams.ts';

export type Browser = {
  /** The part of the address after `#`, with the `#`. */
  hash(): string;
  onAddressChange(look: (hash: string) => void): void;
  /** Passes every menu the design draws through `add`, from the next paint on. */
  menu(add: (html: string) => string): void;
};

export function pageBrowser(app: App): Browser {
  return {
    hash: () => location.hash,
    onAddressChange: (look) => {
      window.addEventListener('hashchange', (event) => look(new URL(event.newURL).hash));
    },
    menu: (add) => {
      const nav: HTMLElement & { _h?: string } = app.$('nav');
      filterWrites(nav, add);
      // The design skips a menu it thinks is already on screen, so it is told to draw it again.
      delete nav._h;
    },
  };
}
