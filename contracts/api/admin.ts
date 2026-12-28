/** What the Access and Audit admin pages receive. */
import type { Action } from './actions.ts';
import type { Role } from './console.ts';

export type AccessRole = { role: Role; may: Action[]; members: number };

/** GET /api/access. `actions` is the column order. Roles run from the least to the most trusted. */
export type AccessView = { actions: Action[]; roles: AccessRole[] };

/** Audit: admins only. Every row is a fact the factory stored and never changes. */
export const AUDIT_PAGE_SIZE = 50;
export const AUDIT_MAX_PAGE_SIZE = 100;

export type AuditKind = 'run' | 'person' | 'factory';

export type AuditEntry = {
  /** ISO text. */
  at: string;
  /** A person's email, or `factory`. */
  who: string;
  kind: AuditKind;
  /** What happened, in words: "planned to building", "stopped the factory". */
  did: string;
  /** What it happened to: a run id, a person's email, or `factory`. */
  on: string;
  /** The note the writer left. May be empty. */
  why: string;
};

/** GET /api/audit?limit=50&offset=0, newest first. */
export type AuditView = { entries: AuditEntry[]; total: number; limit: number; offset: number };
