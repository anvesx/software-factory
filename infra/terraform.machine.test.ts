/** Terraform itself checks the files. `init` downloads the provider, so this needs the network. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const root = import.meta.dirname;
// Kept out of `infra/`: the gate reads every file there, and the provider is huge.
const data = mkdtempSync(path.join(tmpdir(), 'infra-terraform-'));
after(() => rmSync(data, { recursive: true, force: true }));

function terraform(...args: string[]): void {
  const env = { ...process.env, TF_DATA_DIR: data };
  const run = spawnSync('terraform', [`-chdir=${root}`, ...args], { env, encoding: 'utf8' });
  assert.equal(run.status, 0, `${run.error ?? ''}${run.stdout}${run.stderr}`);
}

test('every Terraform file is formatted', () => {
  assert.ok(existsSync(path.join(root, 'main.tf')), 'there is no infra/main.tf to check');
  terraform('fmt', '-check', '-recursive');
});

test('the root and every part it uses are valid for the locked provider', () => {
  assert.ok(existsSync(path.join(root, 'main.tf')), 'there is no infra/main.tf to check');
  terraform('init', '-backend=false', '-input=false', '-lockfile=readonly');
  terraform('validate');
});
