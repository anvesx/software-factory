/** Runs the tests on unbroken code first. Tests that already fail would "notice" every break. */
import { dirname } from 'node:path';
import { CannotRun } from './options.ts';
import { withCopy } from './repo-copy.ts';
import { testsIn } from './repo-files.ts';
import { runTests } from './test-run.ts';

/** How to test one folder, and when a run there counts as endless. */
export interface FolderTests {
  files: string[];
  limitMs: number;
}

export async function runUnbroken(root: string, files: string[], minSeconds: number) {
  const folders = [...new Set(files.map((file) => dirname(file)))];
  return withCopy(root, async (copy) => {
    const tests = new Map<string, FolderTests>();
    for (const folder of folders) {
      const files = testsIn(root, folder);
      if (files.length === 0) throw new CannotRun(`There are no tests in ${folder}.`);
      const run = await runTests(copy, files);
      if (!run.passed) throw new CannotRun(`The tests in ${folder} fail before any break.`);
      if (run.tests === 0) throw new CannotRun(`No test ran in ${folder}.`);
      tests.set(folder, { files, limitMs: Math.max(run.tookMs * 3, minSeconds * 1000) });
    }
    return tests;
  });
}
