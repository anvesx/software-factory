/** Errors the factory may throw when starting. */
export class StartFailed extends Error {
  override name = 'StartFailed';
}

export function portTaken(error: unknown, port: number): unknown {
  if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    return new StartFailed(
      `Port ${port} is already in use: stop what holds it, then run pnpm factory up again.`,
    );
  }
  return error;
}
