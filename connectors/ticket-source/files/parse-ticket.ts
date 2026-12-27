/** Parses the strict markdown ticket format into the shared ticket shape. */
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { WORK_TYPES } from '#contracts/ports/work/ticket-source.ts';

const keys = ['type', 'requester', 'status', 'blockedBy', 'paths'] as const;
type Key = (typeof keys)[number];

export class BadTicket extends Error {
  file: string;
  reason: string;
  constructor(file: string, reason: string) {
    super(`Bad ticket ${file}: ${reason}`);
    this.name = 'BadTicket';
    this.file = file;
    this.reason = reason;
  }
}

export function parseTicket(file: string, text: string): Ticket {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  const header = lines[0]?.match(/^# ([A-Za-z0-9-]+) (.*)$/) ?? bad(file, 'bad title');
  const id = header[1] ?? bad(file, 'bad id');
  const title = header[2]?.trim() ?? bad(file, 'bad title');
  if (!title) bad(file, 'bad title');
  const start = lines[1] === '' ? 2 : 1;
  const divider = lines.indexOf('', start);
  if (divider < 0) bad(file, 'missing body');
  const fields = readFields(file, lines.slice(start, divider));
  const field = (key: Key): string => fields[key] ?? bad(file, `missing ${key}`);
  const type = WORK_TYPES.find((workType) => workType === field('type')) ?? bad(file, 'bad type');
  const status =
    (['todo', 'ready', 'closed'] as const).find((value) => value === field('status')) ??
    bad(file, 'bad status');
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
  };
}

function bad(file: string, reason: string): never {
  throw new BadTicket(file, reason);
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

function readList(file: string, value: string): string[] {
  if (!value) return [];
  const items = value.split(',').map((item) => item.trim());
  if (items.some((item) => !item)) bad(file, 'bad list');
  return items;
}
