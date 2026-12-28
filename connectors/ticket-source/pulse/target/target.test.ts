/** Tests reading where a card says its work goes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card } from '../cards/cards.ts';
import { parseCard } from '../cards/parse-card.ts';
import { card } from '../fake-card.ts';
import { targetIn } from './target.ts';

const parse = (text: string) =>
  targetIn(text, (reason) => {
    throw new Error(reason);
  });

const cases: [name: string, text: string, expected: [string | null, string | null]][] = [
  ['plain', 'Repository: a/b\nBranch: dev', ['a/b', 'dev']],
  ['bullets and bold', '- **Repository:** `a/b`\r\n* **Branch**: main\r\n', ['a/b', 'main']],
  ['more bullets', '+ __repository:__ a/b\n1. __branch__: dev', ['a/b', 'dev']],
  ['colon outside bold', '**Repository**: `a/b`\n**Branch**: dev', ['a/b', 'dev']],
  ['case insensitive repo', 'REPOSITORY: A/B\nrepository: a/b', ['A/B', null]],
  ['exact branch twice', 'Branch: dev\nBranch: dev', [null, 'dev']],
  ['code fences', '```\nRepository: c/d\n```\n~~~\nBranch: x\n~~~\nRepository: a/b', ['a/b', null]],
  ['mention only', 'The repository of this project is clean.\nRepository: a/b', ['a/b', null]],
  ['absent', 'Just some description text', [null, null]],
];

for (const [name, text, [repository, branch]] of cases) {
  test(`targetIn: ${name}`, () => assert.deepEqual(parse(text), { repository, branch }));
}

const errors: [name: string, text: string, reason: string][] = [
  ['empty repo', 'Repository:\n', '"Repository" has no value'],
  ['empty branch', 'Branch: ``\n', '"Branch" has no value'],
  [
    'diff repo',
    'Repository: a/b\nRepository: a/c',
    '"Repository" is written twice with different values',
  ],
  ['diff branch', 'Branch: dev\nBranch: Dev', '"Branch" is written twice with different values'],
];

for (const [name, text, reason] of errors) {
  test(`targetIn error: ${name}`, () => assert.throws(() => parse(text), new RegExp(reason)));
}

test('a facts card may name its target in the facts or above them, but not two targets', () => {
  const above = (line: string, facts: Record<string, string>) => {
    const made = card('A-1', facts);
    return { ...made, description: `${line}\n\n${made.description}` } as Card;
  };
  const both = { repository: 'owner/one', branch: 'dev' };
  assert.deepEqual(parseCard(above('Branch: dev', { Repository: 'owner/one' }), {}).target, both);
  const clash = above('Repository: owner/two', { Repository: 'owner/one' });
  assert.throws(() => parseCard(clash, {}), /"Repository" is written twice/);
});

test('ordinary card reads target from description', () => {
  const desc = 'Task description\n- **Repository:** `owner/ord`\nBranch: feat';
  const made = {
    id: 'card-1',
    title: 'Task',
    description: desc,
    status: 'NOT_STARTED',
    creator: null,
  };
  assert.deepEqual(parseCard(made, {}).target, { repository: 'owner/ord', branch: 'feat' });
});

test('200,000 char line finishes within a second', () => {
  const start = Date.now();
  const text = `${'a '.repeat(100_000)}\nRepository: owner/repo`;
  assert.equal(parse(text).repository, 'owner/repo');
  assert.ok(Date.now() - start < 1000);
});
