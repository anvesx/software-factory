/** The worker patches one SDK version, so it must refuse to run on any other. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { tempDir } from '#packages/test-kit/repo.ts';

const worker = path.join(import.meta.dirname, './worker.py');

/** Runs the worker with only `version` of the SDK installed, or with none. */
async function lastLine(version: string | null): Promise<string> {
  const packages = await tempDir();
  if (version) {
    const info = path.join(packages, `google_antigravity-${version}.dist-info`);
    await mkdir(info);
    await writeFile(
      path.join(info, 'METADATA'),
      `Metadata-Version: 2.1\nName: google-antigravity\nVersion: ${version}\n`,
    );
  }
  const env = { PATH: process.env.PATH, PYTHONPATH: packages };
  const run = promisify(execFile)('python3', [worker, '/no/such/job.json'], { env });
  const { stdout } = await run.catch((error: { stdout: string }) => error);
  return stdout.trim().split('\n').at(-1) ?? '';
}

test('another version, or none, is refused by name', async () => {
  for (const version of ['0.1.25', '0.1.2', null]) {
    const { error } = JSON.parse(await lastLine(version));
    assert.match(error, /google-antigravity.*0\.1\.24/, String(version));
  }
});
