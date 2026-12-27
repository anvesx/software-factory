/** Reads tickets and keeps mutable notes outside their source folder. */
import { access, appendFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  type NoteFile,
  type Ticket,
  TicketNotFound,
  type TicketSource,
} from '#contracts/ports/ticket-source.ts';
import { writeNoteFile } from './note-file.ts';
import { BadTicket, parseTicket } from './parse-ticket.ts';

export { BadTicket } from './parse-ticket.ts';

type Options = { ticketsDir: string; notesDir: string; now: () => Date };
const validId = (id: string) => /^[A-Za-z0-9-]+$/.test(id);

async function exists(file: string) {
  try {
    await access(file);
    return true;
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

export function fileTickets(options: Options): TicketSource {
  const names = () => readdir(options.ticketsDir);
  const fileFor = async (id: string) => {
    if (!validId(id) || !(await names()).includes(`${id}.md`)) throw new TicketNotFound(id);
    return path.join(options.ticketsDir, `${id}.md`);
  };
  const load = async (file: string): Promise<Ticket> => {
    const ticket = parseTicket(file, await readFile(file, 'utf8'));
    if (path.basename(file) !== `${ticket.id}.md`)
      throw new BadTicket(file, 'file name differs from id');
    const closed = await exists(path.join(options.notesDir, `${ticket.id}.closed`));
    return closed ? { ...ticket, status: 'closed' } : ticket;
  };
  return {
    async list() {
      const files = (await names()).filter((name) => name.endsWith('.md'));
      const tickets = await Promise.all(
        files.map((name) => load(path.join(options.ticketsDir, name))),
      );
      return tickets.sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
    },
    get: async (id) => load(await fileFor(id)),
    async comment(id, author, text, file?: NoteFile) {
      await fileFor(id);
      await mkdir(options.notesDir, { recursive: true });
      if (file) await writeNoteFile(options.notesDir, file);
      const note = file
        ? { at: options.now().toISOString(), author, text, file: file.name }
        : { at: options.now().toISOString(), author, text };
      await appendFile(path.join(options.notesDir, `${id}.jsonl`), `${JSON.stringify(note)}\n`);
    },
    async close(id) {
      await fileFor(id);
      await mkdir(options.notesDir, { recursive: true });
      await writeFile(path.join(options.notesDir, `${id}.closed`), '');
    },
  };
}
