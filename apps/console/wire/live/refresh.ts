/** Reads the runs and tickets again and puts the answer on the page. */
import type { RunDetail, RunSummary } from '#contracts/api/console.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { Refusal } from '../accounts/api.ts';
import { showRefusal } from '../accounts/refusal.ts';
import type { Wire } from '../page.ts';
import { runsInOrder } from '../runs/order.ts';
import { toConsoleRuns } from '../runs/runs.ts';

/** One question to the server at a time. A call made while one is running gets a fresh answer. */
export function makeRefresh(wire: Wire): () => Promise<void> {
  let running: Promise<void> | null = null;
  let again = false;
  const loop = async () => {
    try {
      do {
        again = false;
        await readAndReport(wire);
      } while (again);
    } finally {
      running = null;
    }
  };
  return async () => {
    if (wire.app.S.auth !== 'in') return;
    again = running !== null;
    running ??= loop();
    return running;
  };
}

async function readAndReport(wire: Wire): Promise<void> {
  try {
    await read(wire);
    wire.app.S.feed = 'ok';
  } catch (error) {
    const lost = error instanceof Refusal && (error.status === 0 || error.status >= 500);
    // A refusal is an answer too, so the connection is only lost when there was none.
    wire.app.S.feed = lost ? 'lost' : 'ok';
    if (!lost) showRefusal(wire, error);
  }
}

/** Asks the server for the lists, then for everything about the selected run. */
async function read(wire: Wire): Promise<void> {
  const { app, api, stages } = wire;
  const [runs, tickets] = await Promise.all([
    api.get<RunSummary[]>('/api/runs'),
    api.get<Ticket[]>('/api/tickets'),
  ]);
  const shown = toConsoleRuns(runs, null, stages);
  const picked = shown.find((run) => run.id === app.S.sel)?.serverId ?? newest(runs)?.id;
  const detail = picked ? await api.get<RunDetail>(`/api/runs/${picked}`) : null;
  const before = app.cur()?.summary.version;
  // The lists change together, in one step, so no paint sees half of an answer.
  wire.tickets = tickets;
  app.DB.runs = toConsoleRuns(runsInOrder(runs), detail, stages);
  const chosen = app.DB.runs.find((run) => run.serverId === picked);
  // A person may have picked another run while the server answered. Their pick stays.
  if (!app.DB.runs.some((run) => run.id === app.S.sel)) app.S.sel = chosen?.id ?? '';
  // The card at a gate is only drawn again when told: its own check does not know the plan.
  if (before !== chosen?.summary.version) (app.$('right') as { _sig?: string })._sig = '';
}

function newest(runs: RunSummary[]): RunSummary | undefined {
  return [...runs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}
