/**
 * One run's private copy of a repo. Agents see only `files`. Git's own data sits beside it,
 * out of their reach, so an agent cannot plant settings that run when the factory calls git.
 */
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { TestFile } from '#contracts/handoff/evidence.ts';
import { git } from './git.ts';
import { writeFiles } from './write-files.ts';

export type Change = { status: string; path: string; mode: string };

export class GitRoom {
  readonly files: string;
  readonly #gitDir: string;

  private constructor(home: string) {
    this.files = path.join(home, 'files');
    this.#gitDir = path.join(home, 'git');
  }

  /** Opens the room in `home`, or makes it from the remote. Always fetches the latest commits. */
  static async open(home: string, remoteUrl: string): Promise<GitRoom> {
    const room = new GitRoom(home);
    await mkdir(room.files, { recursive: true });
    if (!existsSync(room.#gitDir)) await git(['init', '-q', '--bare', room.#gitDir]);
    await room.git('fetch', '-q', remoteUrl, '+refs/heads/*:refs/remotes/origin/*');
    return room;
  }

  /** Any other git command, run on this room. */
  git(...args: string[]): Promise<string> {
    return git(['--git-dir', this.#gitDir, '--work-tree', this.files, ...args], this.files);
  }

  /** Makes the files match the commit exactly. Ignored files, such as installed packages, stay. */
  async checkout(commit: string): Promise<void> {
    await this.git('read-tree', '--reset', commit);
    await this.git('checkout-index', '-q', '-a', '-f');
    await this.git('clean', '-q', '-f', '-d');
    await this.git('update-ref', '--no-deref', 'HEAD', commit);
  }

  async commit(message: string): Promise<string> {
    await this.git('add', '-A');
    await this.git('commit', '-q', '--allow-empty', '-m', message);
    return this.commitOf('HEAD');
  }

  async commitOf(name: string): Promise<string> {
    return (await this.git('rev-parse', '--verify', `${name}^{commit}`)).trim();
  }

  async treeOf(commit: string): Promise<string> {
    return (await this.git('rev-parse', '--verify', `${commit}^{tree}`)).trim();
  }

  async changes(base: string, commit: string): Promise<Change[]> {
    const raw = await this.git('diff', '--raw', '--no-renames', '-z', base, commit);
    const parts = raw.split('\0').filter(Boolean);
    return parts.flatMap((info, i) => {
      const [, mode = '', , , status = ''] = info.split(' ');
      return i % 2 === 0 ? [{ status, mode, path: parts[i + 1] ?? '' }] : [];
    });
  }

  /** Copies one commit out of another run's or stage's room. */
  async take(from: GitRoom, commit: string): Promise<void> {
    await this.git('fetch', '-q', from.#gitDir, commit);
  }

  async diff(base: string, commit: string): Promise<string> {
    return this.git('diff', '--no-renames', '--no-ext-diff', base, commit);
  }

  write(files: TestFile[]): Promise<void> {
    return writeFiles(this.files, files);
  }
}
