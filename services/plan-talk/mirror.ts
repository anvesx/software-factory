/** Hands a finished plan answer on; a failure here never loses the answer itself. */
import type { Run } from '#contracts/handoff/run.ts';

export type Said = { question: string; answer: string; author: string; planHash: string };
type Sink = {
  said?: ((run: Run, message: Said) => Promise<void>) | undefined;
  log(line: string): void;
};

export async function mirrorTo({ said, log }: Sink, run: Run, message: Said): Promise<void> {
  await said?.(run, message).catch((error) =>
    log(`${run.ticketId}: could not mirror an answer: ${reason(error)}`),
  );
}

export const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));
