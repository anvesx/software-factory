/** Writes the text of a sandbox-exec profile. Pure: the folders arrive as real paths. */
import path from 'node:path';

export class UnsafePath extends Error {
  override name = 'UnsafePath';
}

export type LockRules = {
  writable: string[];
  /** Folders that stay readable even when they sit under a private folder. */
  readable: string[];
  privateDirs: string[];
  /** The one port the command may reach, or null for no network at all. */
  doorPort: number | null;
};

function quoted(folder: string): string {
  if (/["\\]/.test(folder)) throw new UnsafePath(`A profile cannot hold the path ${folder}`);
  return `"${folder}"`;
}

const subpath = (folder: string) => `(subpath ${quoted(folder)})`;

function parents(folder: string): string[] {
  const parent = path.dirname(folder);
  return parent === folder ? [] : [parent, ...parents(parent)];
}

/** A later rule wins, so the order here is the meaning. */
export function lockProfile({ writable, readable, privateDirs, doorPort }: LockRules): string {
  const open = [...readable, ...writable];
  const rules = [
    '(version 1)',
    '(deny default)',
    '(allow process-fork process-exec)',
    '(allow signal (target same-sandbox))',
    '(allow sysctl-read)',
    '(allow file-read*)',
    ...privateDirs.map((folder) => `(deny file-read* ${subpath(folder)})`),
    ...open.map((folder) => `(allow file-read* ${subpath(folder)})`),
    // Programs look up each parent by name on the way to their own folder. This lists nothing.
    ...open.flatMap(parents).map((up) => `(allow file-read-metadata (literal ${quoted(up)}))`),
    ...[...writable, '/dev'].map((folder) => `(allow file-write* ${subpath(folder)})`),
  ];
  // Unix sockets count as network here, so the default also keeps them shut.
  if (doorPort !== null) {
    rules.push(
      `(allow network-outbound (remote tcp "localhost:${doorPort}"))`,
      '(allow network-outbound (literal "/private/var/run/mDNSResponder"))',
    );
  }
  return rules.join('\n');
}
