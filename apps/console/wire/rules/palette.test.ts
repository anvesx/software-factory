import assert from 'node:assert/strict';
import { test } from 'node:test';
import { factsOf } from '../runs/facts.ts';
import { honest } from '../words/words.ts';

/** The command window's answer, in the shape `panels.js` builds it. */
const answered = (title: string, num: string, cap: string, rows: string[][], foot: string[][]) => {
  const list = rows.map(
    ([k, v, tag]) =>
      `<li class="ice"><small>${k}</small><span>${v}</span><small>${tag}</small></li>`,
  );
  const last = foot.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`);
  return (
    `<div class="pl-r"><h2>${title}</h2><div class="big" style="margin-top:8px">` +
    `<b style="font-size:30px">${num}</b><span>${cap}</span></div>` +
    `<ol class="tl">${list.join('')}</ol><div class="foot4">${last.join('')}</div></div>` +
    `<div class="pl-f"><span><i class="kbd">Enter</i>${title}</span></div>`
  );
};
const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const facts = factsOf(undefined, []);

const whatChanged = answered(
  'What V1-900 changed',
  '3',
  'files on no branch yet',
  [
    ['Edited', 'no file changed yet', ''],
    ['Edited', 'no file changed yet', ''],
    ['Never', 'No test that already existed', 'locked'],
  ],
  [['Lines', '48']],
);

test('a run that changed nothing is not shown with edited files', () => {
  const said = words(honest(whatChanged, { ...facts, files: ['planned.ts'] }));
  assert.match(said, /changed 0 files changed so far Lines 0/);
});

test('what changed lists every file in the diff, and only those', () => {
  const said = words(honest(whatChanged, { ...facts, changed: ['a.ts', '<b>.ts'], lines: 9 }));
  assert.match(said, /2 files changed so far Changed a\.ts Changed &lt;b&gt;\.ts Lines 9/);
  assert.doesNotMatch(said, /Never/);
});

test('taking over says no once, with nothing beside it that says yes', () => {
  const window = answered(
    'Take over the sandbox',
    'Yes',
    'your role may do this',
    [['You', 'Owner', 'allowed']],
    [
      ['Needs', 'Approver'],
      ['Undo', 'yes'],
    ],
  );
  const said = words(honest(window, facts));
  assert.equal(
    said,
    'Take over the sandbox No this version cannot do this yet Instead Pause or stop the run Enter close',
  );
});

test('the systems window counts nothing it was not told', () => {
  const foot = [
    ['Needed', '0'],
    ['Optional', '7'],
  ];
  const said = words(honest(answered('Connected systems', '0', 'of 7 systems', [], foot), facts));
  assert.match(said, /Needed not reported Optional not reported/);
});

test('the Models panel names no monthly cap, because none is set', () => {
  assert.equal(honest('prompts, within the monthly cap', facts), 'prompts');
});
