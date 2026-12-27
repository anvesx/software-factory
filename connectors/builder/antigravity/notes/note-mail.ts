/** Carries notes to a working agent, and brings back which ones it has read, through two files. */
import { appendFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type { LiveNotes } from '#contracts/ports/work/agent.ts';

type Options = { notes: LiveNotes; state: string; everyMs: number };

/** Starts looking for notes. Call the function it returns when the work is over. */
export function startMail({ notes, state, everyMs }: Options): () => Promise<void> {
  const sent = new Set<string>();
  const reported = new Set<string>();
  const stopping = new AbortController();

  async function sendNew() {
    for (const { id, text } of await notes.waiting()) {
      if (sent.has(id)) continue;
      await appendFile(path.join(state, 'notes.jsonl'), `${JSON.stringify({ id, text })}\n`);
      sent.add(id);
    }
  }

  async function collectRead() {
    const list = await readFile(path.join(state, 'notes-read.txt'), 'utf8').catch(() => '');
    // The worker writes this file, so only ids that were really sent count.
    const fresh = [...new Set(list.split('\n'))].filter((id) => sent.has(id) && !reported.has(id));
    if (fresh.length === 0) return;
    await notes.wereRead(fresh);
    for (const id of fresh) reported.add(id);
  }

  /** A failed look must not end the agent's work. The next look tries the same notes again. */
  const attempt = (look: () => Promise<void>) => look().catch(() => undefined);

  async function keepLooking() {
    while (!stopping.signal.aborted) {
      await attempt(sendNew);
      await attempt(collectRead);
      await attempt(() => sleep(everyMs, undefined, { signal: stopping.signal }));
    }
  }

  const looking = keepLooking();
  return async () => {
    stopping.abort();
    await looking;
    await attempt(collectRead);
  };
}
