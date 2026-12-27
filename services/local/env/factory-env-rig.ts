/** A full settings file in a temp folder, for the tests that read it. */
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';

export const FULL: Record<string, string> = {
  GOOGLE_CLIENT_ID: 'client-id-value',
  GOOGLE_CLIENT_SECRET: 'client-secret-value',
  GCP_PROJECT: 'project-value',
  GEMINI_FLASH_MODEL: 'flash-value',
  GEMINI_PRO_MODEL: 'pro-value',
  GEMINI_CHECK_MODEL: 'check-value',
  PULSE_URLS: 'https://pulse.example, https://uat.pulse.example/',
};

export async function envFile(t: TestContext, values: Record<string, string>, mode = 0o600) {
  const folder = await mkdtemp(path.join(tmpdir(), 'factory-env-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = path.join(folder, 'factory.env');
  const lines = Object.entries(values).map(([name, value]) => `${name}=${value}`);
  await writeFile(file, `# my settings\n${lines.join('\n')}\n`);
  await chmod(file, mode);
  return file;
}
