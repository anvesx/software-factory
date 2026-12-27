import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkImports } from './imports/imports.ts';
import { checkFileSize } from './size/file-size.ts';
import { checkTicketPaths } from './ticket-paths.ts';

const importing = (path: string, target: string) => [{ path, text: `import x from '${target}';` }];

test('a file of 80 lines passes and one of 81 is refused', () => {
  const file = (lines: number) => [{ path: 'a.ts', text: 'x\n'.repeat(lines) }];
  assert.deepEqual(checkFileSize(file(80)).problems, []);
  assert.equal(checkFileSize(file(81)).problems.length, 1);
});

test('contracts import nothing outside contracts', () => {
  assert.equal(
    checkImports(importing('contracts/a.ts', '#packages/db/pool.ts')).problems.length,
    1,
  );
  assert.equal(
    checkImports(importing('contracts/ports/a.ts', '../events/b.ts')).problems.length,
    0,
  );
});

test('one step may not reach into another step, by alias or by path', () => {
  for (const target of ['#steps/11-verify/run.ts', '../11-verify/run.ts']) {
    assert.equal(checkImports(importing('steps/10-build/run.ts', target)).problems.length, 1);
  }
  assert.equal(checkImports(importing('steps/10-build/run.ts', './prompt.ts')).problems.length, 0);
});

test('one connector may not import its neighbour in the same family', () => {
  const files = importing('connectors/code-host/github/a.ts', '../local-git/b.ts');
  assert.equal(checkImports(files).problems.length, 1);
});

test('a service may join any folders together', () => {
  assert.equal(
    checkImports(importing('services/api/a.ts', '#steps/06-plan/b.ts')).problems.length,
    0,
  );
});

test('a change outside the ticket paths is refused, including look-alike folders', () => {
  const report = checkTicketPaths(
    ['steps/06-plan/a.ts', 'steps/06-planner/b.ts'],
    ['steps/06-plan'],
  );
  assert.deepEqual(report.problems, ['steps/06-planner/b.ts is outside the ticket']);
});
