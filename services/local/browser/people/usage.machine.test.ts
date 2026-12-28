/** An admin reads what a run cost and the exact words an agent got. Nobody else can. */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import pg from 'pg';
import { fakeAgent } from '../../workers/fake-agent.ts';
import { picture } from '../rig/accounts-rig.ts';
import { browserFactory } from '../rig/factory.ts';
import { everything, press, sees } from '../rig/look.ts';

const LIMIT = { timeout: 120_000 };

test('an admin follows the cost of a run down to its prompts', LIMIT, async (t) => {
  const prompts: string[] = [];
  const factory = await costlyFactory(t, prompts);
  const { page, errors, close } = await factory.open('admin', 'usage');
  await press(page, 'Usage');
  await sees(page, 'Cost per solved ticket');
  await sees(page, 'gemini-3.5-flash');
  await picture(page, 'usage-1-summary');
  await press(page, 'V1-900');
  await page.locator('.usage pre').first().waitFor();
  const shown = await page.locator('.usage pre').allTextContents();
  assert.deepEqual(shown.map(trimmed), prompts.map(trimmed));
  assert.match(await everything(page), /Machine cost per month[\s\S]*Not set/i);
  await page.locator('.usage pre').first().scrollIntoViewIfNeeded();
  await picture(page, 'usage-2-prompts');
  assert.deepEqual(errors, []);
  await close();
});

const trimmed = (text: string) => text.trim();

/** A planned run whose first question cost 1.23 dollars. The stand-in agent itself costs nothing. */
async function costlyFactory(t: TestContext, prompts: string[]) {
  const usual = fakeAgent();
  const factory = await browserFactory(t, {
    ask(task) {
      prompts.push(task.prompt);
      return usual.ask(task);
    },
  });
  await factory.planned();
  const { database } = factory.made.settings;
  const client = new pg.Client({ connectionString: `postgres://localhost:5432/${database}` });
  await client.connect();
  await client.query(
    `insert into gemini_calls (at, model, micros, settled, agent_call_id, input_tokens, output_tokens)
     select at, 'gemini-3.5-flash', 1230000, true, id, 820000, 0
     from agent_calls order by at limit 1`,
  );
  await client.end();
  return factory;
}

test('someone who is not an admin is turned away from the address', LIMIT, async (t) => {
  const factory = await browserFactory(t);
  const { page, errors, close } = await factory.open('approver');
  await sees(page, 'No runs yet');
  assert.equal(await page.getByRole('button', { name: 'Usage' }).count(), 0);
  await page.evaluate("location.hash = '#/usage'");
  await sees(page, 'Only an admin can see usage.');
  assert.doesNotMatch(await everything(page), /Cost per solved ticket/);
  assert.deepEqual(errors, []);
  await close();
});
