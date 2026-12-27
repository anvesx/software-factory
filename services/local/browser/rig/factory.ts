/** A whole factory for one browser test: temp folders, its own database, a stand-in agent. */
import type { TestContext } from 'node:test';
import type { Agent } from '#contracts/ports/work/agent.ts';
import { up } from '../../server/up.ts';
import { testFactory } from '../../test-rig/test-factory.ts';
import { signIn } from '../../test-rig/test-person.ts';
import { fakeAgent } from '../../workers/fake-agent.ts';
import { openBrowser, person } from './browser.ts';

export async function browserFactory(t: TestContext, agent: Agent = fakeAgent()) {
  const made = await testFactory();
  const running = await up(made.settings, { ...made.choices, agent: () => agent });
  const browser = await openBrowser();
  t.after(async () => {
    await browser.close();
    await running.stop();
    await made.drop();
  });
  const api = await signIn(running.url, 'approver@factory.local');
  return {
    made,
    api,
    /** Opens the console as `name@factory.local`, or signed out when no name is given. */
    open: (name?: string, film?: string) =>
      person(browser, running.url, {
        ...(name && { email: `${name}@factory.local` }),
        ...(film && { film }),
      }),
    /** Starts the one ready ticket and waits for its plan. For tests about what comes after. */
    async planned() {
      const owner = await signIn(running.url, 'owner@factory.local');
      const { body } = await owner.post('/api/runs', { value: 'V1-900' });
      return api.until(String(body.id), (run) => run.waitingFor === 'plan-approval');
    },
  };
}
