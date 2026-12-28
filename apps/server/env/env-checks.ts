/** The rules that the settings file must pass before the factory uses it. */
import { stat } from 'node:fs/promises';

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
  GEMINI_CHECK_MODEL: `${MODEL} Pick a third model: it writes the hidden tests.`,
  PULSE_URLS: 'Use the address of your Pulse board. Put a comma between two addresses.',
};

/** Names every missing setting at once, so the file is fixed in one go. */
export function refuseMissing(read: (name: string) => string, file: string): void {
  const names = Object.keys(WHERE_TO_GET) as (keyof typeof WHERE_TO_GET)[];
  const missing = names.filter((name) => read(name) === '');
  if (missing.length > 0) {
    const lines = missing.map((name) => `${name} is missing from ${file}. ${WHERE_TO_GET[name]}`);
    throw new BadFactoryEnv(lines.join('\n'));
  }
}

export async function refuseUnsafeFile(file: string): Promise<void> {
  const found = await stat(file).catch(() => null);
  if (!found) throw new BadFactoryEnv(`There is no ${file}. Copy .env.example there, fill it in.`);
  const othersMayRead = (found.mode & 0o077) !== 0;
  if (othersMayRead) {
    throw new BadFactoryEnv(`Other people can read ${file}. Run: chmod 600 ${file}`);
  }
}

export function plainAddress(text: string): string {
  const url = URL.parse(text.trim());
  const isPlain = url?.protocol === 'https:' && !url.username && !url.password && !url.search;
  if (!isPlain) {
    throw new BadFactoryEnv('PULSE_URLS must hold plain addresses that start with https://');
  }
  return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
}

const ON_THIS_MACHINE = ['localhost', '127.0.0.1'];

/** The address people open, when it is not this server's own: the web app, or a public name. */
export function bareOrigin(text: string): string {
  const url = URL.parse(text);
  const safe = url?.protocol === 'https:' || ON_THIS_MACHINE.includes(url?.hostname ?? '');
  if (!url || !safe || url.origin !== text.replace(/\/$/, '')) {
    throw new BadFactoryEnv('PUBLIC_ORIGIN must be like https://os.example, with no path.');
  }
  return url.origin;
}

const MODEL_SETTINGS = ['GEMINI_FLASH_MODEL', 'GEMINI_PRO_MODEL', 'GEMINI_CHECK_MODEL'];

/** One model may not check its own work, so the three settings must name three models. */
export function refuseSameModel(read: (name: string) => string): void {
  for (const name of MODEL_SETTINGS) {
    const earlier = MODEL_SETTINGS.slice(0, MODEL_SETTINGS.indexOf(name));
    const twin = earlier.find((other) => read(other) === read(name));
    if (twin) {
      throw new BadFactoryEnv(`${twin} and ${name} name the same model. Use a different one.`);
    }
  }
}
