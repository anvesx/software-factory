/** The factory-wide emergency stop state, never inferred from process memory. */
export type FactoryView = { stopped: boolean; by: string | null; at: string | null; note: string };
export type FactoryBody = { stopped: boolean; note?: string };
