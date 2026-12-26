import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';

export async function envFile(t: TestContext, values: Record<string, string>, mode = 0o600) {
  const folder = await mkdtemp(path.join(tmpdir(), 'factory-env-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = path.join(folder, 'factory.env');
  const lines = Object.entries(values).map(([name, value]) => `${name}=${value}`);
  await writeFile(file, `# my settings\n${lines.join('\n')}\n`);
  await chmod(file, mode);
  return file;
}
