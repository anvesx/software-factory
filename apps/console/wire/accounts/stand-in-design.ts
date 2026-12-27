/** The design's tiles, panels and buttons as the accounts tests find them before the wire arrives. */
import type { AccountsApp } from '../panels/design-panels.ts';

type Shown = Partial<{ core: boolean; rate: number; note: string }>;
export type DesignSystem = Record<'id' | 'product' | 'status', string> & Shown;

/** Returns the tiles. Every button the design handles itself is noted in `pressed`. */
export function standInDesign(app: AccountsApp, pressed: string[]): DesignSystem[] {
  const old = { status: 'warn', rate: 9, note: 'old' };
  const conns: DesignSystem[] = [
    { id: 'tracker', product: 'Linear', ...old },
    { id: 'code', product: 'GitHub', ...old },
    { id: 'chat', product: 'GitHub', ...old },
  ];
  const design =
    (name: string) =>
    ({ id }: { id?: string }) => ({
      ...{ icon: 'x', title: `the design's ${name} ${id}`, tag: '', body: '' },
    });
  Object.assign(app, {
    conn: (id: string) => conns.find((one) => one.id === id),
    panels: { conn: design('system'), who: design('access'), run: design('run') },
    D: { roles: [{ id: 'admin' }, { id: 'viewer' }] },
  });
  for (const name of ['ctest', 'cdis', 'cdisyes', 'cdisno'])
    app.DO[name] = (id) => void pressed.push(`${name} ${id}`);
  return conns;
}
