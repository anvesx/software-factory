/** Who is signed in. Held in memory: a restart signs everyone out. */
import type { IncomingMessage } from 'node:http';
import type { Person } from '#contracts/ports/login.ts';

const LIFETIME_MS = 12 * 60 * 60 * 1000;

export function readCookie(req: IncomingMessage, name: string): string | undefined {
  const pairs = (req.headers.cookie ?? '').split(';').map((pair) => pair.trim());
  return pairs.find((pair) => pair.startsWith(`${name}=`))?.slice(name.length + 1);
}

export function cookie(origin: string, name: string, value: string): string {
  const secure = origin.startsWith('https:') ? '; Secure' : '';
  const expired = value === '' ? '; Max-Age=0' : '';
  return `${name}=${value}; HttpOnly; SameSite=Lax; Path=/${secure}${expired}`;
}

export class Sessions {
  readonly #open = new Map<string, { person: Person; endsAt: number }>();
  readonly #now: () => Date;
  readonly #newSecret: () => string;

  constructor(now: () => Date, newSecret: () => string) {
    this.#now = now;
    this.#newSecret = newSecret;
  }

  start(person: Person): string {
    const time = this.#now().getTime();
    for (const [id, session] of this.#open) if (session.endsAt <= time) this.#open.delete(id);
    const id = this.#newSecret();
    this.#open.set(id, { person, endsAt: time + LIFETIME_MS });
    return id;
  }

  find(req: IncomingMessage): Person | null {
    const session = this.#open.get(readCookie(req, 'factory_session') ?? '');
    return session && session.endsAt > this.#now().getTime() ? session.person : null;
  }

  end(req: IncomingMessage): void {
    this.#open.delete(readCookie(req, 'factory_session') ?? '');
  }
}
