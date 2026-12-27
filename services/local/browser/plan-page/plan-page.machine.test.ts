/** A person works on a plan on its own page: read, comment, ask, ask for a new one, approve. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { browserFactory } from '../rig/factory.ts';
import { press } from '../rig/look.ts';
import { markText, openPlan } from '../rig/plan-page-rig.ts';

test('the whole plan is shown as a document, with a comment button on every section', async (t) => {
  const factory = await browserFactory(t);
  const run = await factory.planned();
  const { page, errors } = await openPlan(factory, run.id);
  assert.match(await page.locator('#ticket').innerText(), /V1-900/);
  const plan = page.locator('#plan');
  const heads = await plan.locator('h2').allInnerTexts();
  for (const part of ['Requirements', 'What the code does today', 'Tasks']) {
    assert.ok(
      heads.some((head) => head.includes(part)),
      part,
    );
  }
  assert.ok((await plan.locator('li code').count()) > 0);
  assert.doesNotMatch(await plan.innerText(), /^#+ /m);
  assert.equal(await plan.getByRole('button', { name: /^Comment on / }).count(), heads.length);
  assert.deepEqual(errors, []);
});

test('a comment on a section and a comment on marked text are both kept', async (t) => {
  const factory = await browserFactory(t);
  const { page, leave } = await openPlan(factory, (await factory.planned()).id, 'plan-comments');
  await press(page, 'Comment on Tasks');
  await page.fill('#comment-text', 'Name the test too');
  await press(page, 'Add comment');
  const kept = page.locator('#comments');
  await kept.getByText('Name the test too').waitFor();
  await markText(page, '#plan li code');
  const marked = await page.locator('#plan li code').first().innerText();
  await press(page, 'Comment on this text');
  assert.equal(await page.locator('#quoted').innerText(), marked);
  await page.fill('#comment-text', 'Is this <b>the</b> right file?');
  await press(page, 'Add comment');
  await kept.getByText('Is this <b>the</b> right file?').waitFor();
  assert.equal(await kept.locator('blockquote').innerText(), marked);
  await page.reload();
  await kept.getByText('Name the test too').waitFor();
  assert.match(await kept.innerText(), /approver@factory\.local/);
  await leave();
});

test('a question is answered on the page by itself', async (t) => {
  const factory = await browserFactory(t);
  const { page, leave } = await openPlan(factory, (await factory.planned()).id, 'plan-chat');
  await page.fill('#ask-text', 'Does anything else use greet?');
  await press(page, /^Ask$/);
  const chat = page.locator('#chat');
  await chat.getByText('Does anything else use greet?').waitFor();
  await chat.getByText('so nothing else breaks').waitFor();
  assert.equal(await chat.locator('strong').innerText(), 'greet');
  assert.equal(await page.inputValue('#ask-text'), '');
  await leave();
});

test('the approval moves the run on', async (t) => {
  const factory = await browserFactory(t);
  const run = await factory.planned();
  const { page, leave } = await openPlan(factory, run.id, 'plan-approve');
  await press(page, 'Approve the plan');
  await factory.api.until(run.id, (now) => now.waitingFor !== 'plan-approval');
  await page.locator('#approve').waitFor({ state: 'hidden' });
  assert.match(await page.locator('#state').innerText(), /no longer waiting/i);
  await leave();
});
