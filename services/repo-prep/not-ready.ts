/** The connected repo cannot be worked on yet; the message tells its owner what to repair. */
export class RepoNotReady extends Error {
  override name = 'RepoNotReady';
}
