/** The wording rules that take time estimates off the page. */
import type { Rule } from '../words/rule.ts';

/** Keeps the label the pattern caught first, and changes what follows it. */
export const after =
  (text: string): Rule[1] =>
  (_facts, _all, label = '') =>
    label + text;

/**
 * This version does not estimate time. `stage-words.ts` makes every estimate read "Infinity", so
 * each sentence that would have held one is found here and says what is known instead.
 */
export const timeRules: Rule[] = [
  [/\b0 agents working · about Infinity min left/g, 'plain code is working'],
  [/ · about Infinity min (left|to go)/g, ''],
  [
    /(>)Infinity<\/b><span>min left · done about [^<]*/g,
    after('Working</b><span>this version does not estimate time'),
  ],
  [
    /(>)Infinity<\/b><span>min of work left · waiting on a person(?=<)/g,
    after('Waiting</b><span>on a person'),
  ],
  [/(>)Infinity<\/b><span>min of work left[^<]*/g, after('–</b><span>time left is not estimated')],
  [/(>)~Infinity<\/b><span>min · not started yet/g, after('–</b><span>not started yet')],
  [
    /<span class="lab">Start<\/span><span class="lab">Halfway<\/span><span class="lab">About .*?min<\/span>/g,
    '<span class="lab">Not measured yet</span>',
  ],
  [/(<span>time left<\/span><small>)Infinity min/g, after('')],
  [/(<small>|<span class="rt">)Infinity min/g, after('working')],
  [/, Infinity min"/g, ', working"'],
  [/~Infinity min/g, 'no estimate'],
  [/about Infinity min/g, 'not started'],
  [/(<small>(?:Next finish|Done about)<\/small><b>)[^<]*/g, after('not estimated')],
  [/7 days(?=<\/(?:span|small)>)/g, 'after the merge'],
];

type Chip = Record<string, unknown>;

/** The selected run's own chip puts the number and its unit apart, so no sentence rule sees both. */
export const timelessChip = (chip: Chip): Chip =>
  chip.num === 'Infinity' ? { ...chip, num: '–', unit: 'no time estimate' } : chip;
