/** No folder holds more than 10 files and no file is longer than 80 lines, so a person can take in
 * either at a glance. Biome measures the code files; this measures the rest, such as SQL and docs. */
import path from 'node:path';
import { isBorrowed } from '../borrowed.ts';
import type { GateReport, SourceFile } from '../types.ts';

const MAX_FILES = 10;
const MAX_LINES = 80;
const MEASURED_BY_BIOME = /\.[jt]s$/;

export function checkSize(files: SourceFile[]): GateReport {
  return {
    name: 'size',
    checked: files.length,
    problems: [...fullFolders(files), ...longFiles(files)],
  };
}

function fullFolders(files: SourceFile[]): string[] {
  const folders = Map.groupBy(files, (file) => path.dirname(file.path));
  return [...folders]
    .filter(([, inside]) => inside.length > MAX_FILES)
    .map(([folder, inside]) => `${folder} holds ${inside.length} files, the limit is ${MAX_FILES}`);
}

function longFiles(files: SourceFile[]): string[] {
  return files
    .filter((file) => !MEASURED_BY_BIOME.test(file.path) && !isBorrowed(file.path))
    .map((file) => ({ path: file.path, lines: countLines(file.text) }))
    .filter(({ lines }) => lines > MAX_LINES)
    .map(({ path, lines }) => `${path} has ${lines} lines, the limit is ${MAX_LINES}`);
}

function countLines(text: string): number {
  return text.replace(/\n$/, '').split('\n').length;
}
