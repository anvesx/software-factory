/** What a repo's own `factory.json` may say: its commands, and which files stay protected. */
import { z } from 'zod';
import { readJson } from './files/read-json.ts';
import { RepoNotReady } from './not-ready.ts';

const TEST_SET = z.strictObject({
  worker: z.string(),
  files: z.array(z.strictObject({ path: z.string(), content: z.string() })),
  names: z.array(z.string()),
});

const STRINGS = z.array(z.string()).min(1);
const TRAPS = z.strictObject({ pass: TEST_SET, fail: TEST_SET });

const SETTINGS = z.strictObject({
  install: STRINGS,
  tidy: STRINGS,
  lintFiles: STRINGS,
  typeCheck: STRINGS,
  testFiles: STRINGS,
  passedLine: z.string().refine((s) => s.includes('{name}'), { message: 'must contain {name}' }),
  failedLine: z.string().refine((s) => s.includes('{name}'), { message: 'must contain {name}' }),
  assertedLine: z.string(),
  traps: TRAPS,
  fullCheck: STRINGS,
  protectedPaths: z.array(z.string()),
});

export type Settings = z.infer<typeof SETTINGS>;

export function readSettings(text: string | null): Settings {
  const result = SETTINGS.safeParse(readJson('factory.json', text));
  if (!result.success) {
    const field = firstWrongField(result.error);
    throw new RepoNotReady(`factory.json: ${field} is wrong`);
  }

  if (!result.data.install.includes('--ignore-scripts')) {
    throw new RepoNotReady('factory.json: install must include --ignore-scripts');
  }
  return result.data;
}

function firstWrongField(error: z.ZodError): string {
  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys' && issue.keys[0]) {
      return issue.keys[0];
    }
    if (issue.path.length > 0) {
      return issue.path.join('.');
    }
  }
  return 'unknown field';
}
