/** The plan as one Markdown file that a person can read from start to end. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PlanParts } from './plan-text.ts';
import { planText } from './plan-text.ts';

const PARTS: PlanParts = {
  ticketId: 'V1-900',
  title: 'Add a wave',
  goal: 'People can wave',
  outOfScope: ['Bowing'],
  cause: 'greet.mjs has no wave',
  plan: {
    summary: 'Export wave next to greet',
    steps: ['Write `wave`', 'Export it'],
    paths: ['greet.mjs', 'index.mjs'],
  },
  visible: [{ path: 'test/wave.test.mjs', content: "test('waves', () => {});\n" }],
  hiddenCount: 2,
};

test('holds the whole plan, in the order a person reads it', () => {
  assert.equal(
    planText(PARTS),
    `# Plan for V1-900: Add a wave

## Goal

People can wave

## Cause

greet.mjs has no wave

## What will change

Export wave next to greet

## Steps

1. Write \`wave\`
2. Export it

## Files that may change

- \`greet.mjs\`
- \`index.mjs\`

## Out of scope

- Bowing

## Tests that must pass

### \`test/wave.test.mjs\`

\`\`\`
test('waves', () => {});
\`\`\`

2 more test files stay hidden from the builder, so they are not shown here.
`,
  );
});

test('leaves out a part that has nothing in it', () => {
  const empty = { goal: '', cause: '', outOfScope: [], visible: [], hiddenCount: 0 };
  const text = planText({ ...PARTS, ...empty });
  assert.doesNotMatch(text, /Goal|Cause|Out of scope|Tests that must pass|hidden/);
  assert.match(text, /- `index\.mjs`\n$/);
});

test('counts one hidden test file in the singular', () => {
  assert.match(planText({ ...PARTS, hiddenCount: 1 }), /1 more test file stays hidden/);
});

test('a test with backticks in it does not end its own code block', () => {
  const content = 'const a = `x`;\n````\ninside\n````';
  const visible = [{ path: 'a.test.mjs', content }];
  assert.ok(planText({ ...PARTS, visible }).includes(`\`\`\`\`\`\n${content}\n\`\`\`\`\`\n`));
});
