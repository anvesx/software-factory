/** No file is longer than 80 lines, so a person can read any file in one sitting. */
import type { GateReport, SourceFile } from './types.ts';

export const MAX_LINES = 80;

export function countLines(text: string): number {
  const lines = text.split('\n');
  return lines.at(-1) === '' ? lines.length - 1 : lines.length;
}

export function checkFileSize(files: SourceFile[]): GateReport {
  const problems = files
    .filter((file) => countLines(file.text) > MAX_LINES)
    .map((file) => `${file.path} has ${countLines(file.text)} lines, the limit is ${MAX_LINES}`);
  return { name: 'file size', checked: files.length, problems };
}
