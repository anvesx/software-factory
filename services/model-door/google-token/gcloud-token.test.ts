/** The Google token: asked from gcloud, kept 45 minutes, and never shown in an error. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GoogleSignInNeeded, gcloudToken } from './gcloud-token.ts';

const MINUTE = 60_000;

function setup(exitCode = 0) {
  const ran: string[] = [];
  const clock = { now: 0 };
  const token = gcloudToken({
    run: async (command, args) => {
      ran.push([command, ...args].join(' '));
      return { exitCode, output: exitCode ? 'SECRET-DETAIL' : `token-${ran.length}\n` };
    },
    now: () => clock.now,
  });
  return { ran, clock, token };
}

test('it asks gcloud and drops the line end', async () => {
  const { ran, token } = setup();
  assert.equal(await token(), 'token-1');
  assert.deepEqual(ran, ['gcloud auth print-access-token']);
});

test('it keeps the token for 45 minutes, then asks again', async () => {
  const { clock, token } = setup();
  await token();
  clock.now = 45 * MINUTE - 1;
  assert.equal(await token(), 'token-1');
  clock.now = 45 * MINUTE;
  assert.equal(await token(), 'token-2');
});

test('a caller whose token was refused gets a new one at once', async () => {
  const { token } = setup();
  await token();
  assert.equal(await token(true), 'token-2');
  assert.equal(await token(), 'token-2');
});

test('many callers at once start gcloud only once', async () => {
  const { ran, token } = setup();
  await Promise.all([token(), token(), token()]);
  assert.equal(ran.length, 1);
});

test('a failed or empty answer says what to do, hides the detail, and is not kept', async () => {
  const { ran, token } = setup(1);
  for (const _ of [1, 2]) {
    await assert.rejects(token(), (error) => {
      assert.ok(error instanceof GoogleSignInNeeded);
      assert.equal(error.message, 'Run gcloud auth login, then try again.');
      return !JSON.stringify([error.stack, error.cause ?? '']).includes('SECRET-DETAIL');
    });
  }
  assert.equal(ran.length, 2);
  const empty = gcloudToken({ run: async () => ({ exitCode: 0, output: '\n' }), now: () => 0 });
  await assert.rejects(empty(), GoogleSignInNeeded);
});

test('a machine without gcloud gets the same message', async () => {
  const missing = gcloudToken({
    run: async () => {
      throw new Error('spawn gcloud ENOENT');
    },
    now: () => 0,
  });
  await assert.rejects(missing(), GoogleSignInNeeded);
});
