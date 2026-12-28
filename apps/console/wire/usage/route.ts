/** The Usage screen, in the shape the design's router draws. */
import type { Route, Wire } from '../page.ts';
import { usageActions } from './actions.ts';
import { usageReads } from './reads.ts';
import type { UsageState } from './state.ts';
import { noUsageYet } from './state.ts';
import { usageScreen } from './views/screen.ts';

type Geometry = { compact: boolean; W: number; rx: number; rw: number };

export function usageRoute(wire: Wire) {
  const state = noUsageYet();
  const reads = usageReads(wire, state);
  Object.assign(wire.app.DO, usageActions(state, reads));
  return {
    ...bar(wire, state),
    geo: (g: Geometry) => (g.compact ? g : { ...g, rx: 30, rw: g.W - 60 }),
    tiles: () => [],
    head: () =>
      '<div class="hrow"><h1>Usage</h1></div><p class="sub">What the factory solved and what it cost.</p>',
    right: () => {
      // `enter` is true on the one paint after someone arrives, so each visit reads afresh.
      if ((wire.app.S as { enter?: boolean }).enter) void reads.load();
      return { sig: 'usage', html: usageScreen(state, wire.stages), live: true };
    },
  } satisfies Route & Record<string, unknown>;
}

/** The rest of what the design asks of every screen: its caption, tint, command bar and lines. */
function bar({ app }: Wire, state: UsageState) {
  return {
    cap: () => ['Usage', ''],
    tint: () => 'ice',
    strands: () => ({ bundles: [], arcs: [] }),
    cmd: () => ({
      ...{ icon: 'search', cl: 'Usage', quick: [] },
      ph: `Type a command, or press ${app.MAC ? 'Cmd' : 'Ctrl'} K`,
      ...{ small: 'Period', big: `${state.days} days` },
    }),
  };
}
