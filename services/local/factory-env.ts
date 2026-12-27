/** Reads the settings file `.factory/factory.env` and says exactly what is missing from it. */
import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import {
  BadFactoryEnv,
  plainAddress,
  refuseSameModel,
  refuseUnsafeFile,
  validateDailyLimit,
} from './env-checks.ts';

export { BadFactoryEnv };

export type FactoryEnv = {
  google: { clientId: string; clientSecret: string; domain?: string };
  models: { project: string; location: string; flash: string; pro: string; check: string };
  pulseUrls: string[];
  gitHubOrg?: string;
  dailyLimitMicros: number;
};

const GOOGLE_CLIENT = 'Find it at console.cloud.google.com, Google Auth platform, Clients.';
const MODEL = 'Use a Gemini model id from Model Garden at console.cloud.google.com.';

const WHERE_TO_GET = {
  GOOGLE_CLIENT_ID: GOOGLE_CLIENT,
  GOOGLE_CLIENT_SECRET: `${GOOGLE_CLIENT} It is shown once, when the client is made.`,
  GCP_PROJECT: 'Run "gcloud projects list" and use a PROJECT_ID.',
  GEMINI_FLASH_MODEL: MODEL,
  GEMINI_PRO_MODEL: MODEL,
  GEMINI_CHECK_MODEL: `${MODEL} Pick a third model: it writes the hidden tests.`,
  PULSE_URLS: 'Use the address of your Pulse board. Put a comma between two addresses.',
};

type Needed = keyof typeof WHERE_TO_GET;

export function readDailyLimit(text: string): number {
  if (text === '') {
    return 10_000_000;
  }
  return validateDailyLimit(text);
}

export async function factoryEnv(file: string): Promise<FactoryEnv> {
  await refuseUnsafeFile(file);
  // Never process.env: a locked worker on this machine could read that.
  const values = parseEnv(await readFile(file, 'utf8'));
  const read = (name: string) => values[name]?.trim() ?? '';
  const names = Object.keys(WHERE_TO_GET) as Needed[];
  const missing = names.filter((name) => read(name) === '');
  if (missing.length > 0) {
    const lines = missing.map((name) => `${name} is missing from ${file}. ${WHERE_TO_GET[name]}`);
    throw new BadFactoryEnv(lines.join('\n'));
  }
  refuseSameModel(read);
  const domain = read('GOOGLE_DOMAIN');
  const gitHubOrg = read('GITHUB_ORG');
  const dailyLimitMicros = readDailyLimit(read('GEMINI_DAILY_LIMIT_USD'));
  return {
    google: {
      clientId: read('GOOGLE_CLIENT_ID'),
      clientSecret: read('GOOGLE_CLIENT_SECRET'),
      ...(domain && { domain }),
    },
    models: {
      project: read('GCP_PROJECT'),
      location: read('GCP_LOCATION') || 'global',
      flash: read('GEMINI_FLASH_MODEL'),
      pro: read('GEMINI_PRO_MODEL'),
      check: read('GEMINI_CHECK_MODEL'),
    },
    pulseUrls: read('PULSE_URLS').split(',').map(plainAddress),
    ...(gitHubOrg && { gitHubOrg }),
    dailyLimitMicros,
  };
}
