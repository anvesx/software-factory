/** Pull request text is cut cleanly before GitHub's body limit. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleFacts } from './samples/sample-facts.ts';
import { pullRequestText } from './text.ts';

test('a very long text still fits in a GitHub pull request', () => {
  const plan = sampleFacts().plan;
  if (!plan) throw new Error('The sample needs a plan');
  const steps = Array.from({ length: 3000 }, () => 'Round the sum again and again');
  const body = pullRequestText(sampleFacts({ plan: { ...plan, steps } })).body;
  assert.ok(body.length <= 60_000);
  assert.match(body, /The rest did not fit\. Read the whole plan in the factory\.\n$/);
});
