/** One rule the repo must keep. A gate reports how much it looked at, so "0 problems" can be trusted. */
export type SourceFile = { path: string; text: string };
export type GateReport = { name: string; checked: number; problems: string[] };
