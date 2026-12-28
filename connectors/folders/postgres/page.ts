/** Keyset pagination for a private person's active thread list. */
import type { Pool } from 'pg';
import type { ThreadPage } from '#contracts/api/workspace/threads.ts';
import type { OwnerScope } from '#contracts/ports/work/folders.ts';
import type { ThreadRow } from './rows.ts';
import { THREAD, thread } from './rows.ts';

export async function page(
  pool: Pool,
  scope: OwnerScope,
  options: { folderId?: string; q?: string; cursor?: string; limit: number },
): Promise<ThreadPage> {
  const after = options.cursor ? decode(options.cursor) : null;
  const values: unknown[] = [scope.customerId, scope.ownerId];
  const filters = ['t.customer_id=$1', 't.owner_id=$2', 't.archived_at is null'];
  optional(filters, values, options, after);
  values.push(options.limit + 1);
  const { rows } = await pool.query<ThreadRow>(sql(filters, values.length), values);
  return result(rows.map(thread), options.limit);
}

function optional(
  filters: string[],
  values: unknown[],
  options: { folderId?: string; q?: string },
  after: [string, string] | null,
): void {
  if (options.folderId) add(filters, values, 't.folder_id', options.folderId);
  if (options.q) addSearch(filters, values, options.q);
  if (after) addCursor(filters, values, after);
}

function add(filters: string[], values: unknown[], field: string, value: string): void {
  values.push(value);
  filters.push(`${field}=$${values.length}`);
}

function addSearch(filters: string[], values: unknown[], text: string): void {
  values.push(`%${text.replace(/[\\%_]/g, '\\$&')}%`);
  const index = values.length;
  filters.push(
    `(t.title ilike $${index} escape '\\' or t.run_id ilike $${index} escape '\\' or f.name ilike $${index} escape '\\' or exists (select 1 from runs r where r.id=t.run_id and r.ticket_id ilike $${index} escape '\\'))`,
  );
}

function addCursor(filters: string[], values: unknown[], after: [string, string]): void {
  values.push(after[0], after[1]);
  filters.push(`(t.created_at,t.id)<($${values.length - 1},$${values.length})`);
}

function sql(filters: string[], limit: number): string {
  return `select ${THREAD} from threads t join folders f on f.id=t.folder_id where ${filters.join(' and ')} order by t.created_at desc,t.id desc limit $${limit}`;
}

function result(found: ThreadPage['threads'], limit: number): ThreadPage {
  const threads = found.slice(0, limit);
  const last = threads.at(-1);
  return { threads, next: found.length > limit && last ? cursor(last.createdAt, last.id) : null };
}

function cursor(at: string, id: string): string {
  return Buffer.from(JSON.stringify([at, id])).toString('base64url');
}

function decode(value: string): [string, string] {
  return JSON.parse(Buffer.from(value, 'base64url').toString()) as [string, string];
}
