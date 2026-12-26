import { after } from './rules-time.ts';
import type { Rule } from './words.ts';

const SETTINGS = "the factory's settings";

/** The command window opens on every screen, so its demo claims are corrected on every screen. */
export const paletteRules: Rule[] = [
  [/Build starts with 3 agents/g, 'The build starts'],
  [/Only one agent is working in this stage\./g, 'This version cannot steer a running agent.'],
  [/Planner answers here and on the ticket/g, 'factory keeps it with the run'],

  // Take over: nobody can in this version, whatever their role.
  [/Agents pause and you work in the same sandbox/g, 'Nothing yet. Pause or stop the run instead'],
  [
    /(Take over the sandbox<\/h2><div class="big"[^>]*><b[^>]*>)(?:Yes|No)<\/b><span>[^<]*/g,
    after('No</b><span>this version cannot do this yet'),
  ],

  // Who can approve: the server knows the roles, not who holds them.
  [
    /(<b[^>]*>)0(<\/b><span>)(people can approve a plan today)/g,
    (_facts, _all, open = '', middle = '') =>
      `${open}–${middle}This version does not list who can approve a plan`,
  ],
  [/(<small>Plans<\/small><span>)[^<]*/g, after('Approvers, code owners and admins')],
  [/(<small>Merges<\/small><span>)[^<]*/g, after('Code owners and admins')],
  [/(<small>Access<\/small><span>)[^<]*/g, after(`Set in ${SETTINGS}`)],
  [/(<small>Source<\/small><b>)Workspace groups/g, after(SETTINGS)],
  [/(<small>Groups<\/small><span>)[^<]*/g, after('given by the factory')],

  // Systems: nothing reports whether one is up.
  [/(<span>systems<\/span><small>)\d+ of \d+/g, after('no data')],
  [
    /(<b[^>]*>)\d+(<\/b><span>)of \d+ systems are connected/g,
    (_facts, _all, open = '', middle = '') =>
      `${open}–${middle}This version does not report connections`,
  ],
  [
    /<li class="(?:ember)?">(<small>[^<]*<\/small><span>[^<]*<\/span><small>)off(?=<)/g,
    (_facts, _all, row = '') => `<li class="">${row}not reported`,
  ],
];
