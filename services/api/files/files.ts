/** Sends the console's own files and nothing else on this machine. */
import { readFile, realpath } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import { NotFound } from '#contracts/api/http.ts';
import { LIBRARY_FILES } from './library-files.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ts': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

export async function sendFile(res: ServerResponse, consoleDir: string, pathname: string) {
  const file = await readConsoleFile(consoleDir, pathname);
  if (!file) throw new NotFound('Not found');
  const { kind, bytes } = file;
  const body = kind === '.ts' ? stripTypeScriptTypes(bytes.toString('utf8')) : bytes;
  const type = TYPES[kind] ?? 'application/octet-stream';
  res.writeHead(200, { 'content-type': type }).end(body);
}

/** Judged on the real path, so neither `..` nor a symlink can lead out. */
async function readConsoleFile(consoleDir: string, pathname: string) {
  const library = LIBRARY_FILES.get(pathname);
  if (library) return { kind: '.js', bytes: await readFile(library) };
  try {
    const root = await realpath(consoleDir);
    const name = pathname === '/' ? 'index.html' : decodeURIComponent(pathname);
    const real = await realpath(path.join(root, name));
    // Lower case: a disk that ignores case would serve `A.TEST.TS` too.
    const lower = real.toLowerCase();
    if (!real.startsWith(root + path.sep) || lower.endsWith('.test.ts')) return null;
    return { kind: path.extname(lower), bytes: await readFile(real) };
  } catch (error) {
    if (fileIsAbsent(error)) return null;
    throw error;
  }
}

function fileIsAbsent(error: unknown): boolean {
  if (error instanceof URIError) return true;
  const code = (error as NodeJS.ErrnoException).code ?? '';
  return ['ENOENT', 'ENOTDIR', 'EISDIR', 'ENAMETOOLONG', 'ERR_INVALID_ARG_VALUE'].includes(code);
}
