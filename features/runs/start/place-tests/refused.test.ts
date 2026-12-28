/** Proves a start that cannot name one repo and branch is refused, in words for the card. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { refusal, SHOP, TILL } from './rig.ts';

test('a repo nobody connected is refused, and the connected ones are named', async () => {
  assert.equal(
    await refusal({ repository: 'acme/other' }),
    'The card names the repository acme/other, which you have not connected. ' +
      'You have connected acme/shop and acme/Till. ' +
      'Change the "Repository" line, or connect it on the Connectors screen.',
  );
});

test('several repos and no line: all are named, with the line to add', async () => {
  const third = { repo: 'acme/web', repositoryId: 3, parentBranch: 'main' };
  const message = await refusal({}, { repos: [SHOP, TILL, third] });
  assert.match(message, /connected acme\/shop, acme\/Till and acme\/web, /);
  assert.match(message, /Add a line such as "Repository: acme\/shop"/);
});

test('a branch that is not there is refused, whether the card or the repo named it', async () => {
  const none = { repos: [SHOP], branchExists: async () => false };
  const named = await refusal({ branch: 'no-such-branch' }, none);
  assert.match(named, /^The branch no-such-branch does not exist in acme\/shop\. Change/);
  const own = await refusal({}, none);
  assert.match(own, /^The branch main does not exist in acme\/shop\. Add a line .*"Branch: name"/);
});

test('a name git refuses is not asked of GitHub', async () => {
  const branchExists = async () => assert.fail('GitHub was asked');
  const message = await refusal({ branch: 'a..b' }, { repos: [SHOP], branchExists });
  assert.match(message, /^The branch a\.\.b does not exist in acme\/shop\./);
});

test('card text in a comment is cut and cannot mention anybody or break out', async () => {
  const message = await refusal({ repository: `@team\`x\`\n${'y'.repeat(200)}` });
  const [, shown = ''] = message.match(/repository (.*), which/) ?? [];
  assert.equal(shown.length, 100);
  assert.doesNotMatch(shown, /[@`\n]/);
});
