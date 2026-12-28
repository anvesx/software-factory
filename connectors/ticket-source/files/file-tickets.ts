/** Reads tickets and keeps mutable notes outside their source folder. */
import { access, appendFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { NoteFile, Ticket, TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { TicketNotFound } from '#contracts/ports/work/ticket-source.ts';
import { BadTicket } from './bad-ticket.ts';
import { writeNoteFile } from './note-file.ts';
import { parseTicket } from './parse-ticket.ts';

export { BadTicket } from './bad-ticket.ts';

type Options = { ticketsDir: string; notesDir: string; now: () => Date };

export function fileTickets(options: Options): TicketSource {
  const names = () => readdir(options.ticketsDir, { recursive: true });
  // Tickets may sit in sub-folders, so a folder never grows too long to read.
  return {
    async list() {
      const files = (await names()).filter((name) => name.endsWith('.md'));
      const tickets = await Promise.all(
        files.map((name) => loadTicket(options, path.join(options.ticketsDir, name))),
      );
      return tickets.sort(byId);
    },
    get: async (id) => loadTicket(options, await fileFor(options, id)),
    async comment(id, author, text, file?: NoteFile) {
      await fileFor(options, id);
      await mkdir(options.notesDir, { recursive: true });
      if (file) await writeNoteFile(options.notesDir, file);
      const note = file
        ? { at: options.now().toISOString(), author, text, file: file.name }
        : { at: options.now().toISOString(), author, text };
      await appendFile(path.join(options.notesDir, `${id}.jsonl`), `${JSON.stringify(note)}\n`);
    },
    async close(id) {
      await fileFor(options, id);
      await mkdir(options.notesDir, { recursive: true });
      await writeFile(path.join(options.notesDir, `${id}.closed`), '');
    },
  };
}

function byId(left: Ticket, right: Ticket): number {
  if (left.id < right.id) return -1;
  if (left.id > right.id) return 1;
  return 0;
}

async function fileFor(options: Options, id: string) {
  const validId = /^[A-Za-z0-9-]+$/.test(id);
  const names = await readdir(options.ticketsDir, { recursive: true });
  const found = names.find((name) => path.basename(name) === `${id}.md`);
  if (!validId || !found) throw new TicketNotFound(id);
  return path.join(options.ticketsDir, found);
}

async function loadTicket(options: Options, file: string): Promise<Ticket> {
  const ticket = parseTicket(file, await readFile(file, 'utf8'));
  if (path.basename(file) !== `${ticket.id}.md`)
    throw new BadTicket(file, 'file name differs from id');
  const closed = await exists(path.join(options.notesDir, `${ticket.id}.closed`));
  return closed ? { ...ticket, status: 'closed' } : ticket;
}

async function exists(file: string) {
  try {
    await access(file);
    return true;
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}
