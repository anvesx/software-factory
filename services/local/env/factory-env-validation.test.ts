/** Reading `.factory/factory.env`: file permissions, Pulse URLs, and model validation. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { factoryEnv } from './factory-env.ts';
import { envFile } from './factory-env-rig.ts';

const FULL: Record<string, string> = {
  GOOGLE_CLIENT_ID: 'client-id-value',
  GOOGLE_CLIENT_SECRET: 'client-secret-value',
  GCP_PROJECT: 'project-value',
  GEMINI_FLASH_MODEL: 'flash-value',
  GEMINI_PRO_MODEL: 'pro-value',
  GEMINI_CHECK_MODEL: 'check-value',
  PULSE_URLS: 'https://pulse.example, https://uat.pulse.example/',
};

test('a file other people on this machine can read is refused', async (t) => {
  for (const mode of [0o644, 0o640, 0o604]) {
    const file = await envFile(t, FULL, mode);
    await assert.rejects(factoryEnv(file), { name: 'BadFactoryEnv', message: /chmod 600/ });
  }
});

test('a Pulse address must be a plain https address', async (t) => {
  for (const bad of [
    'http://pulse.example',
    'pulse.example',
    'https://user:pw@pulse.example',
    ',',
  ]) {
    const file = await envFile(t, { ...FULL, PULSE_URLS: bad });
    await assert.rejects(factoryEnv(file), (error: Error) => {
      assert.equal(error.name, 'BadFactoryEnv');
      assert.match(error.message, /PULSE_URLS.*https:\/\//);
      assert.doesNotMatch(error.message, /user:pw/);
      return true;
    });
  }
});

test('the start-up environment is not used: a locked worker could read it', async (t) => {
  const { GCP_PROJECT: project = '', ...rest } = FULL;
  process.env.GCP_PROJECT = project;
  t.after(() => delete process.env.GCP_PROJECT);
  await assert.rejects(factoryEnv(await envFile(t, rest)), /GCP_PROJECT is missing/);
});

test('the example file names every setting and holds no secret', async () => {
  const example = await readFile(new URL('../../../.env.example', import.meta.url), 'utf8');
  for (const name of [...Object.keys(FULL), 'GOOGLE_DOMAIN', 'GCP_LOCATION', 'GITHUB_ORG']) {
    assert.match(example, new RegExp(`^#? ?${name}=`, 'm'), name);
  }
  assert.match(example, /^GOOGLE_CLIENT_SECRET=$/m);
});

for (const [first, second] of [
  ['GEMINI_FLASH_MODEL', 'GEMINI_PRO_MODEL'],
  ['GEMINI_PRO_MODEL', 'GEMINI_CHECK_MODEL'],
  ['GEMINI_FLASH_MODEL', 'GEMINI_CHECK_MODEL'],
] as const) {
  test(`${first} and ${second} may not name the same model`, async (t) => {
    const values = { ...FULL, [first]: 'same-value', [second]: 'same-value' };
    await assert.rejects(factoryEnv(await envFile(t, values)), (error: Error) => {
      assert.equal(error.name, 'BadFactoryEnv');
      assert.match(error.message, new RegExp(`${first} and ${second} name the same model`));
      assert.doesNotMatch(error.message, /same-value/);
      return true;
    });
  });
}
