/** Makes model spending fail closed while the factory emergency switch is stopped. */

import type { FactorySwitch } from '#contracts/ports/guards/factory-switch.ts';
import { FactoryStopped } from '#contracts/ports/guards/factory-switch.ts';
import type { Spending } from '#contracts/ports/guards/spending.ts';

export function factorySpending(factory: FactorySwitch, spending: Spending): Spending {
  return {
    reserve: async (call) => {
      if (await isStopped(factory)) throw new FactoryStopped();
      return spending.reserve(call);
    },
    settle: (id, cost) => spending.settle(id, cost),
  };
}

export async function isStopped(factory: Pick<FactorySwitch, 'read'>): Promise<boolean> {
  try {
    return (await factory.read()).stopped;
  } catch {
    return true;
  }
}
