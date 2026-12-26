/** Reading `.factory/factory.env`: what is needed, what is refused, and what a message may say. */
import assert from 'node:assert/strict';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { factoryEnv } from './factory-env.ts';

const FULL: Record<string, string> = {
  GOOGLE_CLIENT_ID: 'client-id-value',
  GOOGLE_CLIENT_SECRET: 'client-secret-value',
  GCP_PROJECT: 'project-value',
  GEMINI_FLASH_MODEL: 'flash-value',
  GEMINI_PRO_MODEL: 'pro-value',
  GEMINI_CHECK_MODEL: 'check-value',
  PULSE_URLS: 'https://pulse.example, https://uat.pulse.example/',
};

async function envFile(t: TestContext, values: Record<string, string>, mode = 0o600) {
  const folder = await mkdtemp(path.join(tmpdir(), 'factory-env-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = path.join(folder, 'factory.env');
  const lines = Object.entries(values).map(([name, value]) => `${name}=${value}`);
  await writeFile(file, `# my settings\n${lines.join('\n')}\n`);
  await chmod(file, mode);
  return file;
}

test('a full file is read, with the optional settings left out', async (t) => {
  assert.deepEqual(await factoryEnv(await envFile(t, FULL)), {
    google: { clientId: 'client-id-value', clientSecret: 'client-secret-value' },
    models: {
      project: 'project-value',
      location: 'global',
      flash: 'flash-value',
      pro: 'pro-value',
      check: 'check-value',
    },
    pulseUrls: ['https://pulse.example', 'https://uat.pulse.example'],
  });
});

test('the optional settings are read when they are there', async (t) => {
  const optional = {
    GOOGLE_DOMAIN: 'example.com',
    GCP_LOCATION: 'us-central1',
    GITHUB_ORG: 'acme',
  };
  const env = await factoryEnv(await envFile(t, { ...FULL, ...optional }));
  assert.equal(env.google.domain, 'example.com');
  assert.equal(env.models.location, 'us-central1');
  assert.equal(env.gitHubOrg, 'acme');
});

for (const name of Object.keys(FULL)) {
  test(`${name} missing or blank stops the start, says where to get it, and shows no value`, async (t) => {
    const { [name]: _gone, ...rest } = FULL;
    for (const values of [rest, { ...FULL, [name]: '' }, { ...FULL, [name]: '"  "' }]) {
      await assert.rejects(factoryEnv(await envFile(t, values)), (error: Error) => {
        assert.equal(error.name, 'BadFactoryEnv');
        assert.match(
          error.message,
          new RegExp(`^${name} is missing from .*factory\\.env\\. .{20,}`),
        );
        assert.doesNotMatch(error.message, /-value/);
        return true;
      });
    }
  });
}

test('every missing setting is named at once, so the file is fixed in one go', async (t) => {
  const { GCP_PROJECT: _project, PULSE_URLS: _urls, ...rest } = FULL;
  await assert.rejects(
    factoryEnv(await envFile(t, rest)),
    /GCP_PROJECT is missing[\s\S]*PULSE_URLS is missing/,
  );
});

test('a missing file says to copy the example', async () => {
  await assert.rejects(factoryEnv('/nowhere/factory.env'), {
    name: 'BadFactoryEnv',
    message: /\/nowhere\/factory\.env.*\.env\.example/,
  });
});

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
  const example = await readFile(new URL('../../.env.example', import.meta.url), 'utf8');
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
