import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GitRoom } from '#packages/git-room/room.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { planFacts } from './facts.ts';
import { usersOf } from './users.ts';

// The import gate reads this file as text, so the sample imports are put together here.
const imports = (what: string, from: string) => `import ${what}from '${from}';\n`;

const files = {
  'AGENTS.md': 'Read docs.\n',
  'README.md': 'Hello\n',
  'docs/rules.md': 'The total rule\n',
  'src/total.ts': 'export const total = 1;\n',
  'src/near.ts': imports('{ total } ', './total.ts'),
  'src/far.test.ts': imports('{ total } ', '../src/total'),
  'src/other.ts': 'const subtotal = 1; // total is elsewhere\n',
  'src/lib/index.ts': 'export {};\n',
  'src/uses-lib.ts': `import './lib/index.ts';\n${imports('x ', './lib')}`,
  'pay/tax_rate.py': 'RATE = 1\n',
  'pay/bill.py': 'from pay.tax_rate import RATE\n',
  'tickets/V1-007.md': '# V1-007 Total\npaths: src/total.ts\n',
};

async function room() {
  const { url, commit } = await makeRemote(files);
  return { opened: await GitRoom.open(await tempDir(), url), base: commit };
}

test('the users of a file are the files that import it, and nobody else', async () => {
  const { opened, base } = await room();
  assert.deepEqual(await usersOf(opened, base, 'src/total.ts'), ['src/far.test.ts', 'src/near.ts']);
  assert.deepEqual(await usersOf(opened, base, 'pay/tax_rate.py'), ['pay/bill.py']);
  assert.deepEqual(await usersOf(opened, base, 'src/lib/index.ts'), ['src/uses-lib.ts']);
  assert.deepEqual(await usersOf(opened, base, 'src/other.ts'), []);
});

test('a folder or a new file has no users and is no error', async () => {
  const { opened, base } = await room();
  assert.deepEqual(await usersOf(opened, base, 'src/brand-new.ts'), []);
  assert.deepEqual(await usersOf(opened, base, 'src'), []);
});

test('the facts hold users, earlier changes, papers that name the file, and the rule files', async () => {
  const { opened, base } = await room();
  const facts = await planFacts(opened, base, ['src/total.ts']);
  assert.deepEqual(facts.usedBy, [
    { path: 'src/total.ts', by: ['src/far.test.ts', 'src/near.ts'] },
  ]);
  assert.deepEqual(facts.history, [`${base.slice(0, 10)} Start`]);
  assert.deepEqual(facts.papers, ['tickets/V1-007.md']);
  assert.deepEqual(facts.docs, ['AGENTS.md', 'README.md', 'docs/rules.md']);
  assert.deepEqual(facts.unmerged, []);
});

test('a branch that changes the same file and is not in the base is unmerged work', async () => {
  const { opened, base } = await room();
  await opened.checkout(base);
  await opened.write([{ path: 'src/total.ts', content: 'export const total = 2;\n' }]);
  const commit = await opened.commit('Someone else rounds it');
  await opened.git('update-ref', 'refs/remotes/origin/round-it', commit);
  const facts = await planFacts(opened, base, ['src/total.ts']);
  assert.deepEqual(facts.unmerged, [`${commit.slice(0, 10)} Someone else rounds it`]);
});
