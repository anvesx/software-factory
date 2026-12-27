/** The rules every change must keep, whoever wrote it. The build, the verify step and the pusher share them. */
import type { Change } from '#packages/git-room/room.ts';
import { isInsideAny } from './inside.ts';

/** No agent may change these in any repo: they steer agents, checks or git itself. */
const ALWAYS_PROTECTED = [
  'AGENTS.md',
  'CLAUDE.md',
  'GEMINI.md',
  'CODEOWNERS',
  '.claude',
  '.codex',
  '.kiro',
  '.github',
  '.gitattributes',
  '.gitmodules',
];
const NORMAL_FILE = new Set(['100644', '100755', '000000']);
const TEST_FILE = /(^|\/)(tests?|__tests__)\/|\.(test|spec)\.[a-z]+$/;

export type ChangeRules = {
  /** The plan's paths plus the approved test files. */
  allowedPaths: string[];
  protectedPaths: string[];
  /** Test files that were written and approved in this run. Only these may be new or differ. */
  approvedTests: string[];
};

/** Returns one plain sentence per broken rule. An empty list means the change keeps them all. */
export function brokenRules(changes: Change[], rules: ChangeRules): string[] {
  return changes.map((change) => problemWith(change, rules)).filter((found) => found !== null);
}

function problemWith(change: Change, rules: ChangeRules): string | null {
  const { path, mode, status } = change;
  const name = path.split('/').at(-1) ?? '';
  const isProtected =
    isInsideAny(path, [...ALWAYS_PROTECTED, ...rules.protectedPaths]) ||
    ALWAYS_PROTECTED.includes(name);
  if (isProtected) return `${path} is protected`;
  if (!NORMAL_FILE.has(mode)) return `${path} is a link or a submodule`;
  if (!isInsideAny(path, rules.allowedPaths)) return `${path} is outside the plan`;
  if (isTestFile(path) && status !== 'A' && !rules.approvedTests.includes(path)) {
    return `${path} is an existing test`;
  }
  return null;
}

export function isTestFile(path: string): boolean {
  return TEST_FILE.test(path);
}
