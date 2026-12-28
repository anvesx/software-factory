/** Validates and writes a builder note from either steering entry point. */
import { BadRequest } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';

export type SteerEntry = { value: unknown; author: string; id: string; now: Date };

export async function addSteerNote(
  store: RunStore,
  run: Run,
  { value, author, id, now }: SteerEntry,
): Promise<string> {
  const text = noteText(value);
  await store.evidence(run).add('steer-note', { id, author, text, at: now.toISOString() });
  return text;
}

function noteText(value: unknown): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new BadRequest('Write something first.');
  if (text.length > 4000) throw new BadRequest('Keep it to 4,000 characters.');
  return text;
}
