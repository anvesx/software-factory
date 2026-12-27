/** The wording rules whose honest version depends on the selected run. */
import type { Facts } from '../runs/facts.ts';
import type { Rule } from '../words/rule.ts';
import { count, safe } from '../words/rule.ts';
import { planRules } from './rules-plan.ts';

const files = (facts: Facts) => count(facts.files.length, 'file');
const steps = (facts: Facts) => count(facts.steps, 'step');

/** The design lists five proofs. The factory shows the checks it really ran. */
function checkList(facts: Facts): string {
  const rows = facts.checks.map(
    ({ name, passed }) => `<li class="${passed ? 'done' : ''}">${safe(name)}</li>`,
  );
  return `<ol class="steps">${rows.join('') || '<li>No check has run yet</li>'}</ol>`;
}

const passed = (facts: Facts) => facts.checks.filter((check) => check.passed).length;

const editedFiles = (facts: Facts) =>
  facts.changed
    .map((file) => `<li class="ice"><small>Changed</small><span>${safe(file)}</span></li>`)
    .join('');

const inRow = (facts: Facts, row: string) =>
  facts.failedIds.some((id) => row.includes(`data-do="sel:${id}"`));

/** Sentences whose honest version depends on the run. They go first: they match whole blocks. */
export const runRules: Rule[] = [
  ...planRules,
  [
    /(\S+): pull request #not opened is ready for a code owner in GitHub\./g,
    (facts, _all, id = '') =>
      facts.questionIds.includes(id) ? `${id} has a question for you.` : `${id} is waiting.`,
  ],
  [/6 steps, 3 files, about \$4\.10, low risk\./g, (facts) => `${steps(facts)}, ${files(facts)}.`],
  [/The plan · 6 steps/g, (facts) => `The plan · ${steps(facts)}`],
  [/\$4\.10 · low risk/g, files],
  [
    /All five proofs are on the pull request\..*?<\/p><ol class="steps">.*?<\/ol>/gs,
    (facts) =>
      `${passed(facts)} of ${count(facts.checks.length, 'check')} passed. ` +
      `Approving here merges it.</p>${checkList(facts)}`,
  ],
  [
    /Proofs · all five before review(.*?)<ol class="steps">.*?<\/ol>/gs,
    (facts, _all, between = '') =>
      `Checks · all must pass before review${between}${checkList(facts)}`,
  ],
  [/Planner wrote a plan of 6 steps/g, (facts) => `Planner wrote a plan of ${steps(facts)}`],
  [/<small>3 files<\/small>/g, (facts) => `<small>${files(facts)}</small>`],
  [/<small>5 proofs<\/small>/g, (facts) => `<small>${count(passed(facts), 'check')}</small>`],
  [
    />3<\/b><span>files on [^<]*(<\/span><\/div><ol class="tl">).*?<\/ol>/gs,
    (facts, _all, list = '') =>
      `>${facts.changed.length}</b><span>${facts.changed.length === 1 ? 'file' : 'files'} ` +
      `changed so far${list}${editedFiles(facts)}</ol>`,
  ],
  [/<small>Lines<\/small><b>48<\/b>/g, (facts) => `<small>Lines</small><b>${facts.lines}</b>`],
  [
    /<button type="button" class="lrow.*?<\/button>/gs,
    (facts, row = '') => (inRow(facts, row) ? row.replaceAll('stopped', 'failed') : row),
  ],
  [
    /<span class="pill ember">Stopped<\/span>/g,
    (facts) => `<span class="pill ember">${facts.failed ? 'Failed' : 'Stopped'}</span>`,
  ],
  [
    /paused by a person/g,
    (facts) => (facts.pausedByFactory ? 'paused by the factory' : 'paused by a person'),
  ],
  [/stopped by a person/g, (facts) => (facts.failed ? 'the run failed' : 'stopped by a person')],
];
