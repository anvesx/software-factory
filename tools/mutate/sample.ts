// A small git repo with its own tests, and a way to run the mutation tool on it.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { TestContext } from 'node:test';

const TOOL = join(import.meta.dirname, '..', 'mutate.ts');

/** Makes the repo. `temp` is the only temporary folder the tool sees, so leftovers show there. */
export function sample(t: TestContext, files: Record<string, string>) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'mutate-test-')));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'repo');
  const temp = join(base, 'temp');
  mkdirSync(join(root, 'node_modules'), { recursive: true });
  mkdirSync(temp);
  const all = { 'package.json': '{"type":"module"}', '.gitignore': 'node_modules\n', ...files };
  for (const [name, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@t.invalid', 'commit', '-qm', 'sample');
  return {
    start: (...args: string[]) => startTool(root, temp, args),
    changes: () => git('status', '--short'),
    leftovers: () => readdirSync(temp),
  };
}

/** Starts the tool. `done` gives its exit code and everything it printed. */
function startTool(cwd: string, temp: string, args: string[]) {
  // Without the last part, `node --test` inside a test run reports to the outer run.
  const env = { ...process.env, TMPDIR: temp, NODE_TEST_CONTEXT: undefined };
  const child = spawn(process.execPath, [TOOL, ...args], { cwd, env });
  let output = '';
  child.stdout.on('data', (part: Buffer) => (output += part));
  child.stderr.on('data', (part: Buffer) => (output += part));
  const done = new Promise<{ code: number | null; output: string }>((resolve) =>
    child.on('close', (code) => resolve({ code, output })),
  );
  return { child, done };
}
