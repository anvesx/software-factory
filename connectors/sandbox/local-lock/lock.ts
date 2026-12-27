/** Runs a command under macOS sandbox-exec: it writes only where told and has no internet. */
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Sandbox, SandboxCommand } from '#contracts/ports/work/sandbox.ts';
import { lockProfile } from './profile.ts';
import { runGroup } from './run-group.ts';

type Options = { doorPort: number; privateDirs: string[]; homeDir: string };

export function localLock({ doorPort, privateDirs, homeDir }: Options): Sandbox {
  const { PATH = '/usr/bin:/bin', LANG = 'en_US.UTF-8' } = process.env;
  const door = `http://localhost:${doorPort}`;
  // The lock shuts the Mac's certificate service, so programs need the certificate file named.
  const doorEnv = {
    HTTPS_PROXY: door,
    HTTP_PROXY: door,
    ALL_PROXY: door,
    SSL_CERT_FILE: '/etc/ssl/cert.pem',
  };

  async function run(request: SandboxCommand) {
    const { command, args, cwd, writable, network, listenPort, timeoutMs } = request;
    const temp = await realpath(await mkdtemp(path.join(tmpdir(), 'factory-run-')));
    try {
      const open = network === 'model-door';
      const profile = lockProfile({
        writable: [...(await real(writable)), temp],
        readable: await real([cwd]),
        privateDirs: await real(privateDirs),
        doorPort: open ? doorPort : null,
        ...(listenPort !== undefined ? { listenPort } : {}),
      });
      const env = { PATH, LANG, HOME: homeDir, TMPDIR: temp, ...(open ? doorEnv : {}) };
      const locked = ['-p', profile, '--', command, ...args];
      return await runGroup('/usr/bin/sandbox-exec', locked, { cwd, env, timeoutMs });
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }

  return { run };
}

async function real(folders: string[]) {
  return Promise.all(folders.map((folder) => realpath(folder)));
}
