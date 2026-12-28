/** Audit tab: who did what and when, from the factory's stored history. */
'use client';
import { useState } from 'react';
import { explain } from '../client';
import { AuditPager } from './AuditPager';
import { AuditTable } from './AuditTable';
import { useAudit } from './useAudit';

export function AuditTab() {
  const [page, setPage] = useState(0);
  const { data, error, isValidating } = useAudit(page);
  if (error) return <p className="empty">{explain(error)}</p>;
  if (!data) return <p className="empty">Loading the audit trail…</p>;
  if (data.total === 0) return <p className="empty">Nothing has been recorded yet.</p>;
  return (
    <>
      <AuditTable entries={data.entries} />
      <AuditPager busy={isValidating} onPage={setPage} page={page} total={data.total} />
    </>
  );
}
