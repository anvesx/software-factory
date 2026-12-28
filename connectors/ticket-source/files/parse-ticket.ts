/** Parses the strict markdown ticket format into the shared ticket shape. */
import type { Target, Ticket } from '#contracts/ports/work/ticket-source.ts';
import { WORK_TYPES } from '#contracts/ports/work/ticket-source.ts';
import { bad } from './bad-ticket.ts';

const keys = ['type', 'requester', 'status', 'blockedBy', 'paths', 'repository', 'branch'] as const;
type Key = (typeof keys)[number];

export function parseTicket(file: string, text: string): Ticket {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  const { id, title } = readHeader(file, lines);
  const start = lines[1] === '' ? 2 : 1;
  const divider = lines.indexOf('', start);
  if (divider < 0) bad(file, 'missing body');
  const fields = readFields(file, lines.slice(start, divider));
  const field = (key: Key): string => fields[key] ?? bad(file, `missing ${key}`);
  const type = WORK_TYPES.find((workType) => workType === field('type')) ?? bad(file, 'bad type');
  const status = readStatus(file, field);
  const requester = field('requester').trim();
  if (!requester) bad(file, 'bad requester');
  const blockedBy = readList(file, field('blockedBy'));
  if (blockedBy.includes(id)) bad(file, 'blocks itself');
  return {
    id,
    title,
    body: lines
      .slice(divider + 1)
      .join('\n')
      .trim(),
    type,
    requester,
    status,
    blockedBy,
    allowedPaths: readList(file, field('paths')),
    target: readTarget(file, fields),
  };
}

function readHeader(file: string, lines: string[]): { id: string; title: string } {
  const [, id, title] = lines[0]?.match(/^# ([A-Za-z0-9-]+) (.*)$/) ?? [];
  if (!id || !title?.trim()) bad(file, 'bad title');
  return { id, title: title.trim() };
}

function readFields(file: string, lines: string[]): Partial<Record<Key, string>> {
  const fields: Partial<Record<Key, string>> = {};
  for (const line of lines) {
    const match = line.match(/^([A-Za-z]+): ?(.*)$/) ?? bad(file, 'bad key');
    const found = match[1] ?? bad(file, 'bad key');
    const value = match[2] ?? bad(file, 'bad value');
    if (!keys.includes(found as Key)) bad(file, 'unknown key');
    const key = found as Key;
    if (fields[key] !== undefined) bad(file, `repeated ${key}`);
    fields[key] = value;
  }
  return fields;
}

function readStatus(file: string, field: (key: Key) => string): 'todo' | 'ready' | 'closed' {
  const value = field('status');
  return (['todo', 'ready', 'closed'] as const).find((s) => s === value) ?? bad(file, 'bad status');
}

function readList(file: string, value: string): string[] {
  if (!value) return [];
  const items = value.split(',').map((item) => item.trim());
  if (items.some((item) => !item)) bad(file, 'bad list');
  return items;
}

function readTarget(file: string, fields: Partial<Record<Key, string>>): Target {
  const repository = readOptional(file, 'repository', fields.repository);
  return { repository, branch: readOptional(file, 'branch', fields.branch) };
}

function readOptional(file: string, name: string, value: string | undefined): string | null {
  if (value === undefined) return null;
  const trimmed = value.trim();
  return trimmed || bad(file, `bad ${name}`);
}
