/** The buttons on a run, and the one way an action reaches the server. */
import type { Body } from '../accounts/api.ts';
import { showRefusal } from '../accounts/refusal.ts';
import type { App, Handler, Wire } from '../page.ts';
import type { ConsoleRun } from '../words/types.ts';

type Read = 'planHash' | 'patchId';
type Decide = (route: string, words: string, read: Read, text?: string) => Promise<boolean>;
type Send = { path: string; body?: Body; done: string };

/** The buttons on a run. Each one is a route the factory already has. */
export function runActions(wire: Wire): Record<string, Handler> {
  const { app } = wire;
  const act = async (route: string, words: string, body?: Body) => {
    const run = app.cur();
    if (!run) return false;
    const path = `/api/runs/${run.serverId}/${route}`;
    return send(wire, { path, done: said(run, words), ...(body && { body }) });
  };
  /** A decision names exactly what was read, so a plan or patch that changed since is refused. */
  const decide: Decide = async (route, words, read, text) => {
    const detail = app.cur()?.detail;
    if (!detail) {
      app.toast('Still loading this run. Try again in a moment.', 'amber');
      return false;
    }
    const value = detail[read];
    return act(route, words, { ...(value !== null && { value }), ...(text && { text }) });
  };
  return {
    pause: () => void act('pause', 'is paused. Agents stop after their current step.'),
    resume: () => void act('resume', 'is running again.'),
    stopyes: () => {
      app.S.confirm = null;
      void act('stop', 'is stopped. Its branch is kept.');
    },
    approve: () => void decide('approve-plan', 'has an approved plan.', 'planHash'),
    github: () => void decide('approve-merge', 'is approved for merge.', 'patchId'),
    sendnote: () => void sendNote(app, decide),
  };
}

async function sendNote(app: App, decide: Decide): Promise<void> {
  const box = document.getElementById('note') as HTMLTextAreaElement | null;
  const text = box?.value.trim() ?? '';
  if (text === '') {
    app.toast('Write what to change first. The Planner only gets your note.', 'amber', 'back');
    box?.focus();
    return;
  }
  const sent = await decide(
    'send-back',
    'went back to the Planner with your note.',
    'planHash',
    text,
  );
  if (sent) app.S.note = null;
}

/** Sends one action. The page says it worked only after the server says so. */
export async function send(wire: Wire, { path, body, done }: Send): Promise<boolean> {
  if (wire.busy) return false;
  wire.busy = true;
  try {
    await wire.api.post(path, body);
    wire.app.toast(done);
    return true;
  } catch (error) {
    showRefusal(wire, error);
    return false;
  } finally {
    wire.busy = false;
    await wire.refresh();
  }
}

function said(run: ConsoleRun, words: string): string {
  return `${run.id} ${words}`;
}
