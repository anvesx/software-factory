/** Test set-up: a made-up worker, and a box of notes it can be sent. */
import path from 'node:path';
import type { LiveNotes, Note } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { antigravityAgent } from '../antigravity-agent.ts';

/** A made-up worker: it does `act` with the two note files, then answers. */
export function agentThat(act: (sent: string, read: string) => Promise<void>) {
  const sandbox: Sandbox = {
    async run(command) {
      const state = command.writable[1] ?? '';
      await act(path.join(state, 'notes.jsonl'), path.join(state, 'notes-read.txt'));
      return { exitCode: 0, output: '{"text":"hi"}\n', timedOut: false };
    },
  };
  const models = { 'gemini-flash': 'a', 'gemini-pro': 'b', 'gemini-checker': 'c' };
  const doors = { doorPort: 1, freePort: async () => 4000 };
  const agent = antigravityAgent({
    ...{ sandbox, models, ...doors, python: '/py', now: () => 0, notesEveryMs: 2 },
  });
  const task = { worker: 'gemini-flash' as const, prompt: 'p', cwd: '/w', timeoutMs: 5000 };
  return (notes: LiveNotes) => agent.ask({ ...task, mode: 'edit', notes });
}

export function box(...notes: Note[]) {
  const read: string[] = [];
  let looks = 0;
  const live: LiveNotes = {
    async waiting() {
      looks += 1;
      return notes.filter(({ id }) => !read.includes(id));
    },
    async wereRead(ids) {
      read.push(...ids);
    },
  };
  return { live, notes, read, looks: () => looks };
}
