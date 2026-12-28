/** Shared test setup for local vault tests. */
import { mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let dir: string;

export async function setUp() {
  dir = join(tmpdir(), `vault-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await mkdir(dir, { recursive: true });
}

export async function tearDown() {
  await rm(dir, { recursive: true, force: true });
}

export function keyFile(name: string) {
  return join(dir, name);
}
