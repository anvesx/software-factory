/** Files copied from elsewhere and used unchanged: the screens designed in `console-ui`, and Spec
 * Kit's templates. They may be longer than 80 lines for as long as they are those same bytes: an
 * edited copy is measured like any other file. */
import { createHash } from 'node:crypto';
import type { SourceFile } from '../types.ts';

const FINGERPRINTS: Record<string, string> = {
  'apps/console/access.css': '9e77a06643d58df81ee230d2eae50526af1f627258283041a8221ec8f7ee85ef',
  'apps/console/access.js': '97ca64175d92a43be1bdcb8bbd23646b70bdbc82931c54c1e2544ccb54c3e8ca',
  'apps/console/app.js': 'dc3f1de4cc12e29a1d1808bd29a7b08a5aefacc2f7bc1e702d875c9b78e06320',
  'apps/console/atlas.js': 'a95524538fb8c153935e6bc9708a8edc0ff9f4a58542060420c543e8395589b9',
  'apps/console/connectors.css': '5199a02a2edd6ec9fa46daba3629e57c6e768b6efb05e718c9c675460c651425',
  'apps/console/connectors.js': '872220f973e392afcb767c4c8154c3a1742f76a9f3f606b9232da91fbec74bc4',
  'apps/console/logic.js': 'cedefec8d63b627a8f9a4a4e74bd290e709e8b56b38fe417ba05142aea6a7b70',
  'apps/console/panels.js': 'e3c5a1298cfa48cb6f2368b7e06f0cbb14b2fbd86c8cb61d31b26e49f877dfcb',
  'apps/console/screens.js': 'c86937a2df592a52a6bc78581b2f07677e2d04c81782c6b3eb7a2ce4edbb7b14',
  'apps/console/signin.css': '981802643d9e4a24c0e32a56e53082057502a93c9de16635f25d85cf0560357b',
  'apps/console/signin.js': 'cae37cca0c776efd00b9d298d461f2605d078a20390ad210e1ea18718420526d',
  'apps/console/styles.css': 'b0f8053dfa40def9a94d5c1d101b7c7b30c06f5096739f22386c40057dbfeb20',
  'packages/plan-text/spec-kit/plan-template.md':
    '3c789335d2d3ff83fd91ac8aaa69100029f6ba1f308d42ffa79b74bfe154a5c5',
  'packages/plan-text/spec-kit/spec-template.md':
    '3945437fc35cd30a5b2bf7beea680337c3516826d3efa5a6b92c4a7eca1ba28e',
  'packages/plan-text/spec-kit/tasks-template.md':
    '1e448e9153462e8c5b5a55231a54c756d870a82950d4dd9425a2bf5b7008a0d9',
};

export function isExactCopy({ path, text }: SourceFile): boolean {
  return FINGERPRINTS[path] === createHash('sha256').update(text).digest('hex');
}
