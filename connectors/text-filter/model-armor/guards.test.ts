/** The guards that a review could remove, or found missing, without another test failing. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Answer, answer, clean, fakeArmor, skipped, TEMPLATE, TOKEN } from './fake-armor.ts';
import { ModelArmorFailed, modelArmor } from './model-armor.ts';

const rest = { template: TEMPLATE, token: async () => TOKEN, timeoutMs: 50 };
const refuses = (reply: Answer) =>
  assert.rejects(fakeArmor(reply).filter.check('some text'), ModelArmorFailed);

// The port promises to look for hidden orders and for secrets, whatever the template says.
for (const name of ['pi_and_jailbreak', 'sdp']) {
  test(`The check fails when the template does not run ${name}`, async () => {
    await refuses(answer({}, { [name]: undefined }));
  });
}

test('The check fails when only a part of one filter ran', async () => {
  const no = { executionState: 'EXECUTION_SUCCESS', matchState: 'NO_MATCH_FOUND' };
  const rai = { raiFilterResult: { ...no, raiFilterTypeResults: { dangerous: skipped } } };
  await refuses(answer({}, { rai }));
});

test('The check fails when a filter ran but does not say what it found', async () => {
  const silent = { executionState: 'EXECUTION_SUCCESS' };
  await refuses(answer({}, { rai: { raiFilterResult: silent } }));
  const unknown = { ...silent, matchState: 'FILTER_MATCH_STATE_UNSPECIFIED' };
  await refuses(answer({}, { rai: { raiFilterResult: unknown } }));
});

test('A refusal is a failure though its body looks clean', async () => {
  await refuses(async () => Response.json({ sanitizationResult: clean() }, { status: 500 }));
});

test('The check fails in time when no access token arrives', { timeout: 2000 }, async () => {
  const fetch = () => assert.fail('a request was made without a token');
  const filter = modelArmor({ ...rest, token: () => new Promise(() => {}), fetch });
  await assert.rejects(filter.check('some text'), ModelArmorFailed);
});

test('A redirect is not followed, so the ticket text goes nowhere else', async () => {
  let redirect: string | undefined;
  const fetch: typeof globalThis.fetch = async (_, init) => {
    redirect = init?.redirect;
    return Response.json({ sanitizationResult: clean() });
  };
  await modelArmor({ ...rest, fetch }).check('some text');
  assert.equal(redirect, 'manual');
});

test('A template name with something before or after it is refused', () => {
  for (const template of [`x/${TEMPLATE}`, `${TEMPLATE}/x`, `${TEMPLATE}?x`]) {
    assert.throws(() => modelArmor({ ...rest, template, fetch }), ModelArmorFailed);
  }
});
