/** Reads the settings file `.factory/factory.env` and says exactly what is missing from it. */
import { readFile, stat } from 'node:fs/promises';
import { parseEnv } from 'node:util';

export type FactoryEnv = {
  google: { clientId: string; clientSecret: string; domain?: string };
  models: { project: string; location: string; flash: string; pro: string };
  pulseUrls: string[];
  gitHubOrg?: string;
};

/** The settings file is missing, readable by others, or incomplete. Its message never holds a value. */
export class BadFactoryEnv extends Error {
  override name = 'BadFactoryEnv';
}

const GOOGLE_CLIENT = 'Find it at console.cloud.google.com, Google Auth platform, Clients.';
const MODEL = 'Use a Gemini model id from Model Garden at console.cloud.google.com.';

const WHERE_TO_GET = {
  GOOGLE_CLIENT_ID: GOOGLE_CLIENT,
  GOOGLE_CLIENT_SECRET: `${GOOGLE_CLIENT} It is shown once, when the client is made.`,
  GCP_PROJECT: 'Run "gcloud projects list" and use a PROJECT_ID.',
  GEMINI_FLASH_MODEL: MODEL,
  GEMINI_PRO_MODEL: MODEL,
  PULSE_URLS: 'Use the address of your Pulse board. Put a comma between two addresses.',
};

type Needed = keyof typeof WHERE_TO_GET;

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
  const domain = read('GOOGLE_DOMAIN');
  const gitHubOrg = read('GITHUB_ORG');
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
    },
    pulseUrls: read('PULSE_URLS').split(',').map(plainAddress),
    ...(gitHubOrg && { gitHubOrg }),
  };
}

async function refuseUnsafeFile(file: string): Promise<void> {
  const found = await stat(file).catch(() => null);
  if (!found) throw new BadFactoryEnv(`There is no ${file}. Copy .env.example there, fill it in.`);
  const othersMayRead = (found.mode & 0o077) !== 0;
  if (othersMayRead) {
    throw new BadFactoryEnv(`Other people can read ${file}. Run: chmod 600 ${file}`);
  }
}

function plainAddress(text: string): string {
  const url = URL.parse(text.trim());
  const isPlain = url?.protocol === 'https:' && !url.username && !url.password && !url.search;
  if (!isPlain) {
    throw new BadFactoryEnv('PULSE_URLS must hold plain addresses that start with https://');
  }
  return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
}
