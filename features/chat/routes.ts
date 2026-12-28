/** Read routes for private thread chat. */

import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest } from '#contracts/api/http.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { Folders } from '#contracts/ports/work/folders.ts';
import type { MessageStore } from '#contracts/ports/work/message-store.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { Allows } from './composer-state.ts';
import { messagePage } from './message-page.ts';
import type { SendDeps } from './send.ts';
import { send } from './send.ts';
import { timeline } from './timeline.ts';

export type ChatDeps = {
  folders: Folders;
  messages: MessageStore;
  store: RunStore;
  customerId: string;
  allows: Allows;
  planHash(evidence: EvidenceLog): Promise<string | null>;
  remarksOn(value: PlanContext): Promise<Remarks>;
};
type PlanContext = {
  run: Run;
  evidence: EvidenceLog;
  hash: string;
  open: boolean;
};
export type Remarks = {
  chat: { author: string | null; text: string }[];
  answering: boolean;
};

export function chatRoutes(deps: ChatDeps): ApiRoute[] {
  return [readRoute(deps)];
}

function readRoute(deps: ChatDeps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/threads/:id/messages',
    needs: 'view',
    handle: ({ me, params, query }) => timeline(deps, me, required(params.id), messagePage(query)),
  };
}

function required(value: string | undefined): string {
  if (!value) throw new BadRequest('Thread id is required.');
  return value;
}

export function chatSendRoutes(deps: SendDeps): ApiRoute[] {
  return [sendRoute(deps)];
}

function sendRoute(deps: SendDeps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/threads/:id/messages',
    needs: 'answer',
    handle: ({ me, params, body }) => send(deps, me, required(params.id), body),
  };
}
