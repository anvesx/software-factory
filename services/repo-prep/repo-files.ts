/** The few files of a connected repo that say how to work in it. */
import { readJson } from './read-json.ts';

const NAMES = [
  'factory.json',
  'package.json',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'pnpm-workspace.yaml',
  '.npmrc',
  'tools/gate.ts',
] as const;

export type RepoFiles = Record<(typeof NAMES)[number], string | null>;
export type ReadFile = (path: string) => Promise<string | null>;

export async function readRepoFiles(readFile: ReadFile): Promise<RepoFiles> {
  const pairs = await Promise.all(NAMES.map(async (name) => [name, await readFile(name)] as const));
  return Object.fromEntries(pairs) as RepoFiles;
}

/** Any repo may hold a `tools/gate.ts`; only the factory's own also carries its name. */
export function isFactoryItself(files: RepoFiles): boolean {
  if (files['tools/gate.ts'] === null) return false;
  return readJson('package.json', files['package.json']).name === 'devx-factory';
}
