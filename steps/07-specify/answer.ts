/** Reads the files and test names a test writer returns. */
import type { TestFile } from '#contracts/handoff/evidence.ts';
import { asObject, textField, textList } from '#packages/agent-kit/read-fields.ts';

export const TEST_FILE = /(^|\/)(tests?|__tests__)\/|\.(test|spec)\.[a-z]+$/;
export const MOST_TEST_FILES = 4;
// One file holds one bug, and a ticket may name more examples than it may have test files.
export const MOST_COPIES = 12;

export function readFiles(value: unknown, most = MOST_TEST_FILES): TestFile[] {
  const { files } = asObject(value);
  if (!Array.isArray(files) || files.length < 1 || files.length > most) {
    throw new Error(`"files" must be a list of 1 to ${most} files`);
  }
  return files.map((each) => {
    const file = asObject(each);
    return { path: textField(file, 'path'), content: textField(file, 'content') };
  });
}

/** A runner reports a file that did not load under its path, so a path is never a test name. */
export function readNames(value: unknown, files: TestFile[]): string[] {
  const names = textList(asObject(value), 'names');
  const bad = names.find((name) => !name.trim() || files.some((file) => name.includes(file.path)));
  if (names.length === 0 || bad !== undefined || new Set(names).size !== names.length) {
    throw new Error('"names" must hold different test names, and no file path');
  }
  return names;
}
