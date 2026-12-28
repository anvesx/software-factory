/** The factory's history in one list: run moves, changes to people, and the emergency switch. Read only. */
import type { AuditEntry } from '../../api/admin.ts';

export type AuditWindow = { limit: number; offset: number };

export interface AuditLog {
  /** Newest first. `total` counts every entry, not only this window. */
  page(customerId: string, window: AuditWindow): Promise<{ entries: AuditEntry[]; total: number }>;
}
