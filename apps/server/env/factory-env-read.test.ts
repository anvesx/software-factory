/** Reading `.factory/factory.env`: what is needed, what is refused, and what a message may say. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { factoryEnv } from './factory-env.ts';
import { envFile, FULL } from './factory-env-rig.ts';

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
    dailyLimitMicros: 1_000_000_000,
    machineMicrosPerMonth: null,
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

test('the public address is a bare origin, and https unless it is this machine', async (t) => {
  for (const good of ['http://localhost:3100', 'https://os.example']) {
    const file = await envFile(t, { ...FULL, PUBLIC_ORIGIN: good });
    assert.equal((await factoryEnv(file)).publicOrigin, good);
  }
  for (const bad of ['http://os.example', 'https://os.example/app', 'os.example']) {
    const file = await envFile(t, { ...FULL, PUBLIC_ORIGIN: bad });
    await assert.rejects(factoryEnv(file), { name: 'BadFactoryEnv', message: /PUBLIC_ORIGIN/ });
  }
});
