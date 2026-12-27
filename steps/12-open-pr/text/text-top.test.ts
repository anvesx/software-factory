/** The "Why" a reviewer reads first: the ticket's own words when it has them. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleFacts } from './samples/sample-facts.ts';
import { topTable } from './text-top.ts';

const withBody = (body: string) => {
  const facts = sampleFacts();
  return topTable({ ...facts, ticket: { ...facts.ticket, body } });
};
const plan = { summary: 'People see the amount they pay.', steps: [], paths: [] };

test("the ticket's own reason is shown, on one line, and stops at the next heading", () => {
  const text = withBody('# T\n\n## Why\nIt would\nnever start.\n\nSo it waits.\n\n## Facts\n- x\n');
  assert.match(text, /\n\| Why \| It would never start\. So it waits\. \|\n/);
});

test('a reason written with Windows line ends, or last in the ticket, is found', () => {
  assert.match(withBody('## Why\r\nIt waits.\r\n\r\n## Facts\r\nx'), /\| Why \| It waits\. \|/);
  assert.match(withBody('## Why\nIt waits.'), /\| Why \| It waits\. \|/);
});

test('a ticket with no reason, or an empty one, shows the goal', () => {
  assert.match(withBody('Fix it'), /\| Why \| People see the amount they pay \|/);
  assert.match(withBody('## Why\n\n## Facts\nx'), /\| Why \| People see the amount they pay \|/);
});

test('a goal that only repeats the first line is left out', () => {
  const facts = sampleFacts({ plan });
  assert.doesNotMatch(topTable({ ...facts, ticket: { ...facts.ticket, body: '' } }), /\| Why/);
});
