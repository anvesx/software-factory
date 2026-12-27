/** Checks where a writer wants to put tests. Code checks every path: the writer's word proves nothing. */
import { lstat } from 'node:fs/promises';
import path from 'node:path';
import type { TestFile } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { brokenRules } from '#packages/change-rules/rules.ts';
import { TEST_FILE } from '../answer.ts';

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
    checkAllowed(file, rules);
    if (used.has(file.toLowerCase())) throw new Error(`${file} is used twice`);
    used.add(file.toLowerCase());
    await checkIsNew(rules.root, file);
  }
}

function checkAllowed(file: string, { ticket, repo, hidden }: Rules): void {
  const plain = path.posix.normalize(file) === file && !file.split('/').includes('..');
  if (!plain || file.startsWith('/')) throw new Error(`${file} is not a plain path in the repo`);
  const [broken] = brokenRules([{ status: 'A', mode: '100644', path: file }], {
    allowedPaths: ticket.allowedPaths,
    protectedPaths: repo.protectedPaths,
    approvedTests: [],
  });
  if (broken) throw new Error(broken);
  if (!TEST_FILE.test(file)) throw new Error(`${file} is not a test file path`);
  if (hidden && !path.posix.basename(file).includes('hidden')) {
    throw new Error(`${file} needs hidden in its name`);
  }
}

async function checkIsNew(root: string, file: string): Promise<void> {
  const there = await lstat(path.join(root, file)).catch(() => null);
  if (there) {
    throw new Error(
      `${file} already exists. Do not change that file. ` +
        'Put the tests in a new file with a different name that says what they test.',
    );
  }
}
