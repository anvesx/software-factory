/** Newer and Older buttons with the row range. The design has no pager, so it reuses its small outline button. */
'use client';
import { AUDIT_PAGE_SIZE } from '#contracts/api/admin.ts';

type Props = { page: number; total: number; busy: boolean; onPage: (page: number) => void };

export function AuditPager({ page, total, busy, onPage }: Props) {
  const first = Math.min(total, page * AUDIT_PAGE_SIZE + 1);
  const last = Math.min(total, (page + 1) * AUDIT_PAGE_SIZE);
  return (
    <div className="row-actions">
      <small>{`${first}–${last} of ${total}`}</small>
      <button
        className="btn outline sm"
        disabled={busy || page === 0}
        onClick={() => onPage(page - 1)}
        type="button"
      >
        Newer
      </button>
      <button
        className="btn outline sm"
        disabled={busy || last >= total}
        onClick={() => onPage(page + 1)}
        type="button"
      >
        Older
      </button>
    </div>
  );
}
