/** The browser is sent only the console's own files, so the import check refuses anything else. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkImports } from './imports.ts';

const problems = (text: string, path = 'apps/console/tickets/a.ts') =>
  checkImports([{ path, text }]).problems;

test('a console file may not import a value from outside the console', () => {
  assert.deepEqual(problems("import { x } from '#contracts/a.ts';"), [
    'apps/console/tickets/a.ts may not import #contracts/a.ts: the browser is sent only apps/console',
  ]);
  for (const text of [
    "import { type A, b } from '#contracts/a.ts';",
    "import { type A } from '#contracts/a.ts';",
    "import x from 'node:fs';",
    "import 'pg';",
    // The browser knows no alias, even one that names a console file.
    "import x from '#apps/console/view.ts';",
    "export { x } from '#contracts/a.ts';",
    "const x = await import('#contracts/a.ts');",
    "import x from '../../../contracts/a.ts';",
  ]) {
    assert.equal(problems(text).length, 1, text);
  }
});

test('a console file may import types from anywhere and code from the console', () => {
  for (const text of [
    "import type { A } from '#contracts/a.ts';",
    "export type { A } from '#contracts/a.ts';",
    "let a: import('#contracts/a.ts').A;",
    "import { x } from '../view.ts';\nimport './b.ts';",
  ]) {
    assert.deepEqual(problems(text), [], text);
  }
});

test('a console test file may import anything', () => {
  assert.deepEqual(problems("import x from 'node:test';", 'apps/console/a.test.ts'), []);
});

test('the words in an exact screen are not read as imports, but an edited one is checked', () => {
  const path = 'apps/console/signin.js';
  const screen = readFileSync(path, 'utf8');
  assert.deepEqual(problems(screen, path), []);
  assert.match(problems(`${screen}\nimport 'pg';`, path).join(), /may not import pg/);
});
