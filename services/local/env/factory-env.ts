/** Reads the settings file `.factory/factory.env` and says exactly what is missing from it. */
import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import {
  BadFactoryEnv,
  dailyLimitMicrosFrom,
  plainAddress,
  refuseMissing,
  refuseSameModel,
  refuseUnsafeFile,
} from './env-checks.ts';

export { BadFactoryEnv };

export type FactoryEnv = {
  google: { clientId: string; clientSecret: string; domain?: string };
  models: { project: string; location: string; flash: string; pro: string; check: string };
  pulseUrls: string[];
  gitHubOrg?: string;
  dailyLimitMicros: number;
};

export async function factoryEnv(file: string): Promise<FactoryEnv> {
  await refuseUnsafeFile(file);
  // Never process.env: a locked worker on this machine could read that.
  const values = parseEnv(await readFile(file, 'utf8'));
  const read = (name: string) => values[name]?.trim() ?? '';
  refuseMissing(read, file);
  refuseSameModel(read);
  const domain = read('GOOGLE_DOMAIN');
  const gitHubOrg = read('GITHUB_ORG');
  const dailyLimitMicros = dailyLimitMicrosFrom(read('GEMINI_DAILY_LIMIT_USD'));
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
