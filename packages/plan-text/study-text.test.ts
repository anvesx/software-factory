/** A plan with a study is written in Spec Kit's shape, with a source for every finding. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { sampleStudy } from '#packages/test-kit/study.ts';
import type { PlanParts } from './plan-text.ts';
import { planText } from './plan-text.ts';

const study = sampleStudy('src/a.ts', 3, 'return a + b;');
const parts: PlanParts = {
  ticketId: 'V1-900',
  title: 'Round the total',
  goal: 'People see cents',
  outOfScope: [],
  cause: '',
  plan: { summary: 'Round once', steps: ['Round it', 'Use it'], paths: ['src/a.ts'], study },
  visible: [],
  hiddenCount: 0,
};
const withStudy = (change: Partial<typeof study>): string =>
  planText({ ...parts, plan: { ...parts.plan, study: { ...study, ...change } } });

test('writes the whole plan word for word', () => {
  const wanted = readFileSync(new URL('./sample-plan.md', import.meta.url), 'utf8');
  assert.equal(planText(parts), wanted);
});

test('every Spec Kit heading in the plan is in the templates we keep', () => {
  const template = ['spec', 'plan', 'tasks']
    .map((name) => new URL(`./spec-kit/${name}-template.md`, import.meta.url))
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
  const headings = [
    '## Summary',
    '## User Scenarios & Testing',
    '### Edge Cases',
    '## Requirements',
    '### Functional Requirements',
    '## Success Criteria',
    '### Measurable Outcomes',
    '## Assumptions',
    '## Constitution Check',
  ];
  const lines = planText(parts).split('\n');
  for (const heading of headings) {
    assert.ok(template.includes(heading), `${heading} is not Spec Kit's`);
    assert.ok(lines.includes(heading), `${heading} is missing`);
  }
});

test('shows a change as a source by its short name', () => {
  const sources = [{ commit: '0123456789abcdef', quote: 'V1-001 Add totals' }];
  const text = withStudy({ alreadyDone: [{ says: 'Totals exist', sources }] });
  assert.ok(text.includes('- Totals exist\n  - Change `0123456789`: `V1-001 Add totals`\n'));
});

test('keeps a quote with backticks as code', () => {
  const sources = [{ path: 'a.md', line: 1, quote: '`x` and ``y``' }];
  const text = withStudy({ today: [{ says: 'Marks', sources }] });
  assert.ok(text.includes('  - `a.md:1`: ``` `x` and ``y`` ```\n'));
});

test('says in words when a part is empty', () => {
  const text = withStudy({ edgeCases: [], assumptions: [], risks: [], choices: [], today: [] });
  assert.equal(text.split('\nNone found.\n').length - 1, 7);
});

test('numbers stories by priority and marks the parts of each scenario', () => {
  const [first] = study.stories;
  assert.ok(first);
  const text = withStudy({ stories: [first, { ...first, title: 'Second' }] });
  assert.ok(text.includes('### User Story 2 - Second (Priority: P2)\n'));
  assert.ok(text.includes('1. **Given** 0.1 and 0.2, **When** they are added, **Then** the'));
});

test('keeps the cause, what is out of scope and the tests', () => {
  const text = planText({ ...parts, cause: 'Nothing rounds', outOfScope: ['Tax'], hiddenCount: 1 });
  assert.ok(text.includes('**Goal**: People see cents\n\n**Cause**: Nothing rounds\n\n'));
  assert.ok(text.includes('\n## Out of scope\n\n- Tax\n'));
  assert.ok(text.includes('\n## Tests that must pass\n\n1 more test file stays hidden'));
});
