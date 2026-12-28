/** A thread's title: its ticket's title, read from the checkout when the run's board is gone. */
import path from 'node:path';
import { fileTickets } from '#connectors/ticket-source/files/file-tickets.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { Parts } from '../worlds/parts.ts';

export async function titleOf({ worlds, settings }: Parts, run: Run): Promise<string> {
  try {
    const { tickets } = await worlds.full(run);
    return (await tickets.get(run.ticketId)).title;
  } catch (error) {
    if (run.repo !== settings.repo.name) throw error;
    const own = fileTickets({
      ticketsDir: path.join(settings.sourceDir, 'tickets'),
      notesDir: path.join(settings.dataDir, 'notes'),
      now: () => new Date(),
    });
    return (await own.get(run.ticketId)).title;
  }
}
