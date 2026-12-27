import type { RunDetail } from '#contracts/api/console.ts';
import type { Body } from '../accounts/api.ts';
import { showRefusal } from '../accounts/refusal.ts';
import type { Handler, Wire } from '../page.ts';
import type { ConsoleRun } from '../words/types.ts';

type Read = (detail: RunDetail) => string | null;
const PLAN: Read = (run) => run.planHash;
const PATCH: Read = (run) => run.patchId;

type Send = { path: string; body?: Body; done: string };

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

const said = (run: ConsoleRun, words: string) => `${run.id} ${words}`;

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
  const decide = async (route: string, words: string, read: Read, text?: string) => {
    const detail = app.cur()?.detail;
    if (!detail) {
      app.toast('Still loading this run. Try again in a moment.', 'amber');
      return false;
    }
    const value = read(detail);
    return act(route, words, { ...(value !== null && { value }), ...(text && { text }) });
  };
  const sendNote = async () => {
    const box = document.getElementById('note') as HTMLTextAreaElement | null;
    const text = box?.value.trim() ?? '';
    if (text === '') {
      app.toast('Write what to change first. The Planner only gets your note.', 'amber', 'back');
      box?.focus();
    } else if (await decide('send-back', 'went back to the Planner with your note.', PLAN, text)) {
      app.S.note = null;
    }
  };
  return {
    pause: () => void act('pause', 'is paused. Agents stop after their current step.'),
    resume: () => void act('resume', 'is running again.'),
    stopyes: () => {
      app.S.confirm = null;
      void act('stop', 'is stopped. Its branch is kept.');
    },
    approve: () => void decide('approve-plan', 'has an approved plan.', PLAN),
    github: () => void decide('approve-merge', 'is approved for merge.', PATCH),
    sendnote: () => void sendNote(),
  };
}
