/** Hands out free ports and tracks which are held by running tasks. */
export class Ports {
  private held = new Set<number>();
  private next: () => Promise<number>;
  constructor(next: () => Promise<number>) {
    this.next = next;
  }
  /** Runs the work with a port no other running task has, and frees the port after it. */
  async hold<T>(work: (port: number) => Promise<T>): Promise<T> {
    const port = await this.take();
    try {
      return await work(port);
    } finally {
      this.giveBack(port);
    }
  }
  async take(): Promise<number> {
    for (let attempt = 0; attempt < 100; attempt++) {
      const port = await this.next();
      if (!this.held.has(port)) {
        this.held.add(port);
        return port;
      }
    }
    throw new Error('Could not find a free port');
  }
  giveBack(port: number): void {
    this.held.delete(port);
  }
}
