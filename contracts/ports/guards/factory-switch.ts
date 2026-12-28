/** Persistent factory emergency stop boundary for every work-starting path. */
import type { FactoryView } from '../../api/factory.ts';

export interface FactorySwitch {
  read(): Promise<FactoryView>;
  set(stopped: boolean, by: string, note: string): Promise<FactoryView>;
}

export class FactoryStopped extends Error {
  override name = 'FactoryStopped';
  constructor() {
    super(
      'The factory is stopped. An admin must start it before Gemini calls or new steps can run.',
    );
  }
}
