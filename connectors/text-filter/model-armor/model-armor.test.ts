/** What Model Armor found reaches the caller, and never the text itself. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, fakeArmor, found } from './fake-armor.ts';

const matched = { filterMatchState: 'MATCH_FOUND' };
const rules = async (reply: ReturnType<typeof answer>) =>
  (await fakeArmor(reply).filter.check('some text')).map((finding) => finding.rule);

test('Text in which every filter ran and found nothing gives an empty list', async () => {
  const armor = fakeArmor();
  assert.deepEqual(await armor.filter.check('Add a dark theme 👋'), []);
  assert.deepEqual(armor.texts, ['Add a dark theme 👋']);
});

const matches: [string, object][] = [
  ['pi_and_jailbreak', { piAndJailbreakFilterResult: found }],
  ['malicious_uris', { maliciousUriFilterResult: found }],
  ['csam', { csamFilterFilterResult: found }],
  ['sdp', { sdpFilterResult: { inspectResult: found } }],
  ['rai', { raiFilterResult: found }],
];

for (const [name, result] of matches) {
  test(`A match in ${name} is one finding`, async () => {
    assert.deepEqual(await rules(answer(matched, { [name]: result })), [name]);
  });
}

test('Two filters that match are two findings', async () => {
  const filters = Object.fromEntries(matches.slice(0, 2));
  const names = await rules(answer(matched, filters));
  assert.deepEqual(names.sort(), ['malicious_uris', 'pi_and_jailbreak']);
});

test('A match counts when only one of the two places reports it', async () => {
  const sdp = { sdpFilterResult: { inspectResult: found } };
  assert.deepEqual(await rules(answer({}, { sdp })), ['sdp']);
  assert.deepEqual(await rules(answer(matched)), ['model-armor']);
});

test('A match counts though another filter did not finish', async () => {
  const sdp = { sdpFilterResult: { inspectResult: found } };
  const reply = answer({ ...matched, invocationResult: 'PARTIAL' }, { sdp });
  assert.deepEqual(await rules(reply), ['sdp']);
});

test('A finding does not repeat the text that was found', async () => {
  const inspectResult = { ...found, findings: [{ infoType: 'PASSWORD', quote: 'hunter2' }] };
  const reply = answer(matched, { sdp: { sdpFilterResult: { inspectResult } } });
  const findings = await fakeArmor(reply).filter.check('password=hunter2');
  assert.ok(!JSON.stringify(findings).includes('hunter2'));
});

test('An empty text has nothing to check, so no request is made', async () => {
  const armor = fakeArmor();
  assert.deepEqual(await armor.filter.check(''), []);
  assert.deepEqual(armor.texts, []);
});
