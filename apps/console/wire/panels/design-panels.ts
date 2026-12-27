/** Lets a real panel take the place of one of the design's, and leaves the others alone. */
import type { App, Handler } from '../page.ts';

export type Drawn = { icon: string; title: string; tag: string; body: string; foot?: string };
type DrawPanel = (picked: { kind: string; id?: string }) => Drawn;
/** One tile on the design's Connectors screen. */
type System = {
  product: string;
  short?: string;
  status: string;
  rate: number;
  note: string | null;
};

/** The page once the design's last script, `panels.js`, has run. */
export type AccountsApp = App & {
  panels: Record<string, DrawPanel>;
  conn(id: string): System | undefined;
  D: { roles: { id: string }[] };
};

/** One button name, two owners: the design keeps the button wherever it is not about our accounts. */
export function either(
  isOurs: (arg: string) => boolean,
  ours?: Handler,
  design?: Handler,
): Handler {
  return (arg, element) => (isOurs(arg) ? ours : design)?.(arg, element);
}

/** Reads again each time a panel is opened, so it never shows what was true an hour ago. */
export function whenOpened(
  app: AccountsApp,
  isOurs: (id: string) => boolean,
  read?: Handler,
): void {
  const open = app.DO.tile;
  app.DO.tile = (id, element) => {
    open?.(id, element);
    if (isOurs(id)) read?.('');
  };
}

export function drawn(design: DrawPanel | undefined, picked: Parameters<DrawPanel>[0]): Drawn {
  if (!design) throw new Error(`The design has no ${picked.kind} panel`);
  return design(picked);
}
