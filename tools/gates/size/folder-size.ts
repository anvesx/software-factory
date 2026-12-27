/** No folder holds more than 10 files, so a person can see a whole folder at a glance. */
import path from 'node:path';
import type { GateReport, SourceFile } from '../types.ts';

export const MAX_FILES = 10;

export function checkFolderSize(files: SourceFile[]): GateReport {
  const counts = countByFolder(files);
  const problems = [...counts].filter(([, count]) => count > MAX_FILES).map(describe);
  return { name: 'folder size', checked: counts.size, problems };
}

function countByFolder(files: SourceFile[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const file of files) {
    const folder = path.dirname(file.path);
    counts.set(folder, (counts.get(folder) ?? 0) + 1);
  }
  return counts;
}

function describe([folder, count]: [string, number]): string {
  return `${folder} holds ${count} files, the limit is ${MAX_FILES}`;
}
