/** What the planner found in the code before it planned. Every source is checked by code, not trusted. */

/** One line of one file. `quote` is copied from it; `line` is filled in by the factory. */
export type FileSource = { path: string; line: number; quote: string };
/** One earlier change. `quote` is copied from the change's title. */
export type CommitSource = { commit: string; quote: string };
export type Source = FileSource | CommitSource;

export type Finding = { says: string; sources: Source[] };

/** One user story in Spec Kit's shape. `accepts` holds Given / When / Then lines. */
export type Story = { title: string; why: string; test: string; accepts: string[] };

/** One other place that uses a file this plan changes. */
export type Impact = { path: string; effect: string };

export type PlanStudy = {
  /** Most important first: the first is P1. */
  stories: Story[];
  edgeCases: string[];
  requirements: string[];
  success: string[];
  assumptions: string[];
  /** What the code does today. */
  today: Finding[];
  /** What earlier changes and tickets already did, so it is not built twice. */
  alreadyDone: Finding[];
  /** Business and project rules this change must keep. */
  rules: Finding[];
  impact: Impact[];
  risks: { risk: string; answer: string }[];
  choices: { decision: string; why: string; rejected: string }[];
};
