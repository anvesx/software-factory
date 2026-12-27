/** Checks what a test writer returns. Code checks every path: the writer's word proves nothing. */
import { lstat } from 'node:fs/promises';
import path from 'node:path';
import type { TestFile } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { asObject, textField, textList } from '#packages/agent-kit/read-fields.ts';
import { brokenRules } from '#packages/change-rules/rules.ts';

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

type Rules = {
  root: string;
  ticket: Ticket;
  repo: RepoProfile;
  taken: TestFile[];
  hidden: boolean;
};

export async function checkTestPaths(files: TestFile[], rules: Rules): Promise<void> {
  const used = new Set(rules.taken.map((file) => file.path.toLowerCase()));
  for (const { path: file } of files) {
    const plain = path.posix.normalize(file) === file && !file.split('/').includes('..');
    if (!plain || file.startsWith('/')) throw new Error(`${file} is not a plain path in the repo`);
    const [broken] = brokenRules([{ status: 'A', mode: '100644', path: file }], {
      allowedPaths: rules.ticket.allowedPaths,
      protectedPaths: rules.repo.protectedPaths,
      approvedTests: [],
    });
    if (broken) throw new Error(broken);
    if (!TEST_FILE.test(file)) throw new Error(`${file} is not a test file path`);
    if (rules.hidden && !path.posix.basename(file).includes('hidden')) {
      throw new Error(`${file} needs hidden in its name`);
    }
    if (used.has(file.toLowerCase())) throw new Error(`${file} is used twice`);
    used.add(file.toLowerCase());
    const there = await lstat(path.join(rules.root, file)).catch(() => null);
    if (there) {
      throw new Error(
        `${file} already exists. Do not change that file. ` +
          'Put the tests in a new file with a different name that says what they test.',
      );
    }
  }
}
