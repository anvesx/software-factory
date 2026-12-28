/** How the factory works on its own repo. */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import { traps } from '#packages/test-kit/traps.ts';

export function selfRepo(sourceDir: string, remotePath: string): RepoProfile {
  return {
    name: 'factory',
    remoteUrl: pathToFileURL(remotePath).href,
    parentBranch: 'main',
    // A copy, because a room has no network. -c clones the blocks, so it is quick on this disk.
    setup: ['cp', '-Rc', path.join(sourceDir, 'node_modules'), 'node_modules'],
    tidy: ['pnpm', '--silent', 'format'],
    lintFiles: ['pnpm', 'exec', 'biome', 'lint', '--error-on-warnings'],
    typeCheck: ['pnpm', '--silent', 'types'],
    testFiles: ['node', '--test', '--test-reporter=tap'],
    passedLine: 'ok \\d+ - {name}',
    failedLine: 'not ok \\d+ - {name}',
    assertedLine: "code: 'ERR_ASSERTION'",
    traps,
    fullCheck: ['pnpm', '--silent', 'gate', '--room'],
    protectedPaths: [
      'contracts',
      'tools',
      'tickets',
      'package.json',
      'pnpm-lock.yaml',
      'docs/working-rules.md',
      'config',
    ],
  };
}
