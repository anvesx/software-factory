/** A person who uses the factory over HTTP, as the console would. */
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import type { RunDetail } from '#contracts/api/console.ts';

export async function signIn(origin: string, email: string) {
  const first = await fetch(`${origin}/auth/start?as=${email}`, { redirect: 'manual' });
  const cookie = first.headers.getSetCookie()[0]?.split(';')[0] ?? '';
  const location = new URL(String(first.headers.get('location')), origin);
  const back = await fetch(location, { redirect: 'manual', headers: { cookie } });
  const session = back.headers.getSetCookie().find((c) => c.startsWith('factory_session='));
  const headers = { cookie: session?.split(';')[0] ?? '' };
  const person = {
    async get(url: string) {
      return (await fetch(origin + url, { headers })).json();
    },
    async post(url: string, body: object = {}) {
      const send = { ...headers, origin, 'content-type': 'application/json' };
      const options = { method: 'POST', headers: send, body: JSON.stringify(body) };
      const reply = await fetch(origin + url, options);
      return { status: reply.status, body: await reply.json() };
    },
  };
  return {
    ...person,
    /** Looks at the run until it is as asked. A paused run fails at once, with why. */
    async until(id: string, ready: (run: RunDetail) => boolean) {
      for (let i = 0; i < 1200; i++) {
        const run = (await person.get(`/api/runs/${id}`)) as RunDetail;
        if (ready(run)) return run;
        if (run.status === 'paused') assert.fail(`paused: ${JSON.stringify(run.history.at(-1))}`);
        await sleep(100);
      }
      return assert.fail('the run never got there');
    },
  };
}
