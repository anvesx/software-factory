/** Runs test files once and says how it went. */
import { spawn } from 'node:child_process';
import { runningGroups, stopGroup } from './clean-up.ts';

export interface TestRun {
  passed: boolean;
  tests: number;
  tookMs: number;
}

/** Without a limit it waits for as long as the tests need. A stopped run did not pass. */
export async function runTests(cwd: string, files: string[], limitMs?: number): Promise<TestRun> {
  const started = performance.now();
  // Without the last part, `node --test` inside a test run reports to the outer run.
  const env = { ...process.env, NODE_TEST_CONTEXT: undefined };
  const args = ['--test', '--test-reporter=tap', ...files];
  const child = spawn(process.execPath, args, {
    cwd,
    env,
    detached: true,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const group = child.pid;
  if (group === undefined) throw new Error('The tests could not be started.');
  runningGroups.add(group);
  const timer = limitMs === undefined ? undefined : setTimeout(() => stopGroup(group), limitMs);

  let output = '';
  child.stdout.on('data', (part: Buffer) => {
    output += part;
  });
  const code = await new Promise<number | null>((resolve) => child.on('close', resolve));
  clearTimeout(timer);
  runningGroups.delete(group);
  return {
    passed: code === 0,
    tests: countTests(output, files),
    tookMs: performance.now() - started,
  };
}

/** Node reports a file without any test as one passed test named after the file. */
function countTests(output: string, files: string[]): number {
  const names = [...output.matchAll(/^ *(?:not )?ok \d+ - (.*)$/gm)].map((line) => line[1] ?? '');
  return names.filter((name) => !files.includes(name)).length;
}
