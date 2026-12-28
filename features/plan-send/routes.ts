/** `POST /api/runs/:id/plan/send`: all the highlight comments and a chat message, in one request. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { Remarks } from './batch.ts';
import { sendComments } from './send.ts';

export function planSendRoutes(remarks: Remarks): ApiRoute[] {
  return [
    {
      method: 'POST',
      path: '/api/runs/:id/plan/send',
      needs: 'answer',
      handle: ({ me, params, body }) => sendComments(remarks, params.id, me, body),
    },
  ];
}
