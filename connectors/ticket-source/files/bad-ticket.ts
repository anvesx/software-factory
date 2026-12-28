/** Error thrown when a ticket file is malformed. */
export class BadTicket extends Error {
  file: string;
  reason: string;
  constructor(file: string, reason: string) {
    super(`Bad ticket ${file}: ${reason}`);
    this.name = 'BadTicket';
    this.file = file;
    this.reason = reason;
  }
}

export function bad(file: string, reason: string): never {
  throw new BadTicket(file, reason);
}
