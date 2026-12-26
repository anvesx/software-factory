import type { Rule } from './words.ts';

const NO_CONNECTORS =
  'This version does not report on connected systems yet, so nothing here says whether one is up.';
const NO_ACCESS = 'This version does not report who may reach what yet, so the grid is empty.';

/**
 * The server has no data for these two screens in version 1. "Not connected" or "no access" would
 * be a claim, so they say that nothing was reported.
 */
export const blankRules: Record<string, Rule[]> = {
  connectors: [
    [/<p class="sub">\d+ of \d+ connected\..*?<\/p>/gs, `<p class="sub">${NO_CONNECTORS}</p>`],
    [/factory blocked/g, 'no data'],
    [/not connected/g, 'not reported'],
    [/>(unplugged|blocks the factory)</g, '>no data<'],
    [/\d+ of \d+ systems · 0 events an hour/g, 'no system reported yet'],
    [/Nothing yet\. Events show up here once a system is connected\./g, 'No events reported yet.'],
  ],
  access: [
    [/<p class="sub">People get a role.*?<\/p>/gs, `<p class="sub">${NO_ACCESS}</p>`],
    [/no access|nobody here/g, 'not reported'],
    [/<span class="n">0<\/span>/g, '<span class="n">–</span>'],
    [/, 0 (people|agents|apps?)\b/g, ', count not reported'],
    [/\b0 people in /g, 'People not listed · '],
    [/\b0 people can approve a plan today/g, 'This version does not list who can approve a plan'],
    [
      /To change who is in this role, change the group in Google Workspace\. The factory reads it at sign-in\./g,
      "To change who is in this role, change the factory's settings.",
    ],
    [/No agent is asking for anything\./g, 'No requests reported.'],
  ],
};

type Chip = Record<string, unknown>;

/** The design draws a made-up trend line behind some numbers, and a zero where nothing is known. */
export function honestChip(chip: Chip, route: string): Chip {
  const { spark: _madeUp, ...real } = chip;
  if (route === 'connectors' || route === 'access') return { ...real, num: '–', unit: 'no data' };
  if (real.unit === 'days of watching') return { ...real, num: '✓', unit: 'merged' };
  return real;
}
