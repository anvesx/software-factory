/** A temp tickets folder for the tests of this connector. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { fileTickets } from './file-tickets.ts';

export const text = (id: string, head: Record<string, string> = {}) => {
  const fields = {
    type: 'bug-fix',
    requester: 'ana@factory.local',
    status: 'ready',
    blockedBy: 'V1-001, V1-002',
    paths: 'a/b, docs/c.md',
    ...head,
  };
  const lines = Object.entries(fields).map(([key, value]) => `${key}: ${value}`);
  return `# ${id} Fix the thing\n${lines.join('\n')}\n\n## Why\n\nBecause.\n`;
};

export function setup(t: TestContext, tickets: Record<string, string>) {
  const root = mkdtempSync(path.join(tmpdir(), 'tickets-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const ticketsDir = path.join(root, 'tickets');
  const notesDir = path.join(root, 'notes');
  const options = { ticketsDir, notesDir, now: () => new Date('2026-01-02T03:04:05Z') };
  mkdirSync(ticketsDir);
  for (const [name, body] of Object.entries(tickets)) {
    writeFileSync(path.join(ticketsDir, name), body);
  }
  return { root, ticketsDir, notesDir, options, source: fileTickets(options) };
}
