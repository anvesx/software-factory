/** Demo claims are corrected; words people wrote are not, even when they are the same words. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { factsOf } from '../runs/facts.ts';
import { stages } from '../runs/sample.ts';
import { safe } from './rule.ts';
import { correctStages } from './stage-words.ts';
import { honest } from './words.ts';

const facts = factsOf(undefined, []);

test('a title made of demo sentences is shown exactly as written', () => {
  const title = 'Infinity min left · 6 steps, 3 files, about $4.10, low risk. "7 days" stopped';
  const shown = honest(`<b>${safe(title)}</b><p>~Infinity min</p>`, facts);
  assert.equal(shown, `<b>${title.replaceAll('"', '&quot;')}</b><p>no estimate</p>`);
});

test('a stage names only the agents that run, and no length of time', () => {
  const all = structuredClone(stages);
  correctStages(all);
  assert.deepEqual([all.build?.agents, all.verify?.agents], [['Builder'], []]);
  assert.deepEqual([all.build?.typ, all['gate-plan']?.typ], [Infinity, stages['gate-plan']?.typ]);
});

test('estimates of time say that nothing is estimated', () => {
  const chip = '<b>Infinity</b><span>min left · done about 09:41</span>';
  const said = '<b>Working</b><span>this version does not estimate time</span>';
  assert.equal(honest(chip, facts), said);
});

test('the command window does not count people or systems it cannot see', () => {
  const said = honest(
    '<b>0</b><span>people can approve a plan today</span><span>systems</span><small>3 of 14</small>',
    facts,
  );
  assert.doesNotMatch(said, /\d|today/);
  assert.match(said, /does not list who can approve a plan/);
});
