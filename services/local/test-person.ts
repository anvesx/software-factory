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
  return personWith(origin, session?.split(';')[0] ?? '');
}

/** The same person, once they have a session cookie. */
export function personWith(origin: string, cookie: string) {
  const headers = { cookie };
  const person = {
    /** Opens a page that sends the browser on, and tells where to. */
    async sentTo(url: string): Promise<URL> {
      const reply = await fetch(origin + url, { headers, redirect: 'manual' });
      const location = reply.headers.get('location');
      assert.ok(location, `${url} sent nobody on: ${reply.status} ${await reply.text()}`);
      return new URL(location, origin);
    },
    async get(url: string) {
      return readJson(url, await fetch(origin + url, { headers }));
    },
    async post(url: string, body: object = {}) {
      const send = { ...headers, origin, 'content-type': 'application/json' };
      const options = { method: 'POST', headers: send, body: JSON.stringify(body) };
      const reply = await fetch(origin + url, options);
      return { status: reply.status, body: await readJson(url, reply) };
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

/** The answer as JSON, null when it is empty. Says which address answered with something else. */
async function readJson(url: string, reply: Response) {
  const text = await reply.text();
  if (text === '') return null;
  try {
    return JSON.parse(text);
  } catch {
    return assert.fail(`${url} answered ${reply.status} without JSON: "${text}"`);
  }
}

export type Person = ReturnType<typeof personWith>;
