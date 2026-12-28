/** The audit route: one page of the factory's history, for admins, newest first. */
import type { AuditView } from '#contracts/api/admin.ts';
import { AUDIT_MAX_PAGE_SIZE, AUDIT_PAGE_SIZE } from '#contracts/api/admin.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest } from '#contracts/api/http.ts';
import type { AuditLog } from '#contracts/ports/accounts/audit-log.ts';

export function auditRoutes(deps: { audit: AuditLog; customerId: string }): ApiRoute[] {
  return [
    {
      method: 'GET',
      path: '/api/audit',
      needs: 'manage-users',
      handle: async ({ query }) => {
        const limit = whole(query.limit, AUDIT_PAGE_SIZE, 'limit', 1);
        const offset = whole(query.offset, 0, 'offset', 0);
        const { entries, total } = await deps.audit.page(deps.customerId, { limit, offset });
        return { entries, total, limit, offset } satisfies AuditView;
      },
    },
  ];
}

/** Plain digits only: "7.0", "-1", "1e1" and " 5" are refused, not guessed at. */
function whole(written: string | undefined, fallback: number, name: string, least: number) {
  if (written === undefined) return fallback;
  const value = /^\d{1,9}$/.test(written) ? Number(written) : Number.NaN;
  const most = name === 'limit' ? AUDIT_MAX_PAGE_SIZE : Number.MAX_SAFE_INTEGER;
  if (Number.isInteger(value) && value >= least && value <= most) return value;
  throw new BadRequest(`${name} must be a whole number from ${least} to ${most}`);
}
