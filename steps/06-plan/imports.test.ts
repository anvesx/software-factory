import assert from 'node:assert/strict';
import { test } from 'node:test';
import { importsFile } from './imports.ts';

const yes: [string, string, string][] = [
  ['src/a.ts', "import {\n  one,\n  two,\n} from './b.ts';", 'src/b.ts'],
  ['src/a.ts', "export { one } from './b';", 'src/b.ts'],
  ['src/a.ts', "const b = await import('./b.js');", 'src/b.ts'],
  ['src/a.js', "const b = require('../lib');", 'lib/index.js'],
  ['src/a.ts', "import { x } from '#packages/kit/x.ts';", 'packages/kit/x.ts'],
  ['src/a.ts', "import { x } from '@/kit/x';", 'src/kit/x.ts'],
  ['pay/bill.py', 'from .tax import RATE', 'pay/tax.py'],
  ['pay/bill.py', 'from pay import (\n  tax,\n)', 'pay/tax.py'],
  ['pay/eu/bill.py', 'from .. import tax', 'pay/tax.py'],
  ['bill.py', 'import pay.tax as t, os', 'pay/tax.py'],
  ['app/bill.py', 'import pay.tax', 'app/pay/tax.py'],
];

const no: [string, string, string][] = [
  ['src/a.ts', "import { b } from './other/b.ts';", 'src/b.ts'],
  ['src/a.ts', "import b from 'b';", 'src/b.ts'],
  ['src/a.ts', '// b.ts is described elsewhere', 'src/b.ts'],
  ['src/a.ts', "import { b } from './bb.ts';", 'src/b.ts'],
  ['src/a.ts', "import { b } from './b.ts';", 'old/src/b.ts'],
  ['web/bill.py', 'import tax', 'pay/tax.py'],
];

for (const [file, code, target] of yes) {
  test(`${JSON.stringify(code)} uses ${target}`, () => {
    assert.equal(importsFile(file, code, target), true);
  });
}

for (const [file, code, target] of no) {
  test(`${JSON.stringify(code)} does not use ${target}`, () => {
    assert.equal(importsFile(file, code, target), false);
  });
}
