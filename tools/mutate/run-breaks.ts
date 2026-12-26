/** Runs the tests once for every break, a few at a time. */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Break } from './breaks.ts';
import { copyFile, withCopy } from './repo-copy.ts';
import type { FolderTests } from './run-unbroken.ts';
import { runTests } from './test-run.ts';

const MOST_WORKERS = 4;

export interface Result {
  broken: Break;
  noticed: boolean;
}

export async function runBreaks(root: string, breaks: Break[], tests: Map<string, FolderTests>) {
  const results: Result[] = [];
  const waiting = breaks.entries();
  const worker = async (copy: string) => {
    for (const [place, broken] of waiting) {
      results[place] = { broken, noticed: await isNoticed(copy, broken, tests) };
      copyFile(root, copy, broken.file);
    }
  };
  const workers = Math.min(MOST_WORKERS, breaks.length);
  await Promise.all(Array.from({ length: workers }, () => withCopy(root, worker)));
  return results;
}

async function isNoticed(copy: string, broken: Break, tests: Map<string, FolderTests>) {
  const folder = tests.get(dirname(broken.file));
  if (folder === undefined) throw new Error(`The tests for ${broken.file} were never run.`);
  writeFileSync(join(copy, broken.file), broken.brokenSource);
  const run = await runTests(copy, folder.files, folder.limitMs);
  return !run.passed;
}
