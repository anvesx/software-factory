/** Gathers what the planner must know: users of the files, their history, papers and rule files. */
import type { GitRoom } from '#packages/git-room/room.ts';
import { filesHolding } from './grep.ts';
import { usersOf } from './users.ts';

export { usersOf };

export type PlanFacts = {
  usedBy: { path: string; by: string[] }[];
  history: string[];
  unmerged: string[];
  papers: string[];
  docs: string[];
};

const RULE_FILES = ['AGENTS.md', 'CLAUDE.md', 'CONTRIBUTING.md', 'README.md'];
const ONE_LINE = ['--no-merges', '--format=%h %s', '--abbrev=10', '--max-count=20'];

export async function planFacts(room: GitRoom, base: string, files: string[]): Promise<PlanFacts> {
  const usedBy: PlanFacts['usedBy'] = [];
  for (const path of files) {
    const by = await usersOf(room, base, path);
    if (by.length > 0) usedBy.push({ path, by });
  }
  const docs = await ruleFiles(room, base);
  return {
    usedBy,
    docs,
    history: await commits(room, [base], files),
    unmerged: await commits(room, ['--remotes=origin', '--not', base], files),
    papers: await papersNaming(room, base, files, docs),
  };
}

async function commits(room: GitRoom, which: string[], files: string[]): Promise<string[]> {
  if (files.length === 0) return [];
  const lines = await room.git('log', ...ONE_LINE, ...which, '--', ...files);
  return lines.split('\n').filter(Boolean);
}

async function ruleFiles(room: GitRoom, base: string): Promise<string[]> {
  const names = await room.git('ls-tree', '-r', '--name-only', base, '--', ...RULE_FILES, 'docs');
  const found = names.split('\n').filter((name) => name.endsWith('.md'));
  return found.sort().slice(0, 40);
}

/** Tickets and notes that name a file, or the folder it is in. */
async function papersNaming(room: GitRoom, base: string, files: string[], docs: string[]) {
  const folders = files.map((file) => file.split('/').slice(0, -1).join('/'));
  const words = [...files, ...folders.filter((folder) => folder.includes('/'))];
  if (words.length === 0) return [];
  const found = await filesHolding(room, base, [...new Set(words)], '*.md');
  return found
    .filter((path) => !docs.includes(path))
    .sort()
    .slice(0, 20);
}
