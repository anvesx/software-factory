/** Runs the mutation tests of each folder that changed since a branch, one folder at a time. */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { changedSince } from './repo.ts';

const folders = foldersWithTests(changedSince(process.argv[2] ?? 'dev'));
const weak = folders.filter((folder) => !survivesMutation(folder));

console.log(`${folders.length} folders checked, ${weak.length} below 80%: ${weak.join(', ')}`);
process.exitCode = weak.length > 0 ? 1 : 0;

function foldersWithTests(files: string[]): string[] {
  const sources = files.filter((file) => /^(?!.*\.test\.ts$).*\.ts$/.test(file));
  return [...new Set(sources.map((file) => path.dirname(file)))].filter(hasUnitTests);
}

function hasUnitTests(folder: string): boolean {
  return existsSync(folder) && readdirSync(folder).some(isUnitTest);
}

function isUnitTest(file: string): boolean {
  return file.endsWith('.test.ts') && !file.endsWith('.machine.test.ts');
}

function survivesMutation(folder: string): boolean {
  const env = { ...process.env, MUTATE: folder };
  return spawnSync('pnpm', ['mutate'], { env, stdio: 'inherit' }).status === 0;
}
