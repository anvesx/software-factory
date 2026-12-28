/** How the factory works on its own repo. */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import { traps } from '#packages/test-kit/traps.ts';
import { copyPackages } from '#services/repo-prep/install/copy-packages.ts';

export function selfRepo(sourceDir: string, remotePath: string): RepoProfile {
  return {
    name: 'factory',
    remoteUrl: pathToFileURL(remotePath).href,
    parentBranch: 'main',
    setup: copyPackages(sourceDir),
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

/** The `owner/name` of the checkout's GitHub remote, so local runs file under the same folder. */
export function githubName(sourceDir: string, fallback: string): string {
  try {
    const args = ['-C', sourceDir, 'remote', 'get-url', 'origin'];
    const url = execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' }).trim();
    return /github\.com[/:]([\w.-]+\/[\w.-]+?)(\.git)?$/.exec(url)?.[1] ?? fallback;
  } catch {
    return fallback;
  }
}
