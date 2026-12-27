/** The wording rules for things the server does not report. */
import type { Rule } from '../words/rule.ts';
import { after, timelessChip } from './rules-time.ts';

const UNKNOWN = 'This version does not report whether this is connected.';
const NO_TOKENS = 'This version does not report on tokens.';
const NO_ACCESS =
  'An admin picks a role to see, invite and change people. What each role may reach is not reported yet, so the grid is empty.';

const NOT_ACCOUNT = '(?<!(?:Tracker|Code host|Sign-in).*)';

/**
 * The server reports on sign-in, the tracker and the code host. It has no data for the other
 * systems, or for who may reach what: "not connected" or "no access" would be a claim, so those say
 * that nothing was reported.
 */
export const blankRules: Record<string, Rule[]> = {
  connectors: [
    [/\d+ of \d+ connected\. /g, ''],
    [/ Chat is off, so questions go to the ticket\./g, ''],
    [
      /(\d+) of \d+ systems · \d+ events an hour/g,
      (_facts, _all, on = '') => `${on} of 3 systems connected`,
    ],
    [/^\d+ jobs · \d+ systems$/g, '3 systems reported'],
    [new RegExp(`${NOT_ACCOUNT}not connected`, 'gs'), 'not reported'],
    [/>unplugged</g, '>no data<'],
    [
      /(<h1>Connectors<\/h1>)<button[^>]*tile:(?!tracker|code)[^>]*>.*?<\/button>/gs,
      (_facts, _all, title = '') => title,
    ],
    [/<div class="cx-stream[^>]*><\/div>/g, ''],
    [/<i class="bar"><\/i><span class="lab">Bars = events[^<]*<\/span>/g, ''],
    [/<b>0<\/b><span>events an hour/g, '<b>–</b><span>no events reported'],
    [/The factory runs without this\.( Until it is connected, [^<]*\.)?/g, UNKNOWN],
    [/No\. The factory runs without it\./g, 'not reported'],
    [/\(off(: [^)]*)?\)/g, '(not reported)'],
    [/Nothing yet\. Events show up here once a system is connected\./g, 'No events reported yet.'],
    [/Reads tickets with the factory label/g, 'Reads the cards assigned to you'],
    [/Posts status and questions on tickets/g, 'Starts a run for each new card'],
  ],
  access: [
    [/<p class="sub">People get a role.*?<\/p>/gs, `<p class="sub">${NO_ACCESS}</p>`],
    [/no access|nobody here/g, 'not reported'],
    [/<span class="n">0<\/span>/g, '<span class="n">–</span>'],
    [/, 0 (people|agents|apps?)\b/g, ', count not reported'],
    [/<b>0<\/b><span>people in [^<]*/g, '<b>–</b><span>not listed'],
    [/\b0 people in /g, 'People not listed · '],
    [/\b0 people can approve a plan today/g, 'This version does not list who can approve a plan'],
    [
      /To change who is in this role, change the group in Google Workspace\. The factory reads it at sign-in\./g,
      'An admin changes who is in this role, on this screen.',
    ],
    [/<b>0<\/b><span>(agents share this identity|code host app)/g, '<b>–</b><span>not reported'],
    [/(>People<\/span><span>)0(?=<)/g, after('not listed')],
    [/The code host makes a token for this app[^<]*one hour\./g, NO_TOKENS],
    [/Made when a run starts and gone when the run ends\./g, NO_TOKENS],
    [/No agent is asking for anything\./g, 'No requests reported.'],
  ],
};

type Chip = Record<string, unknown>;

/** The design draws a made-up trend line behind some numbers, and a zero where nothing is known. */
export function honestChip(chip: Chip, route: string): Chip {
  const { spark: _madeUp, ...real } = timelessChip(chip);
  if (route === 'connectors' || route === 'access') return { ...real, num: '–', unit: 'no data' };
  if (real.unit === 'days of watching') return { ...real, num: '✓', unit: 'merged' };
  if (real.label === 'Agents working') return { ...real, unit: 'right now' };
  return real;
}
