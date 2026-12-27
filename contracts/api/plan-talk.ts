/** What the plan page asks the server for: the plan's text, the comments on it and the chat about it. */

/** `section` is the heading it stands under. `quote` is the marked text, or '' for the whole section. */
export type PlanComment = {
  id: string;
  author: string;
  section: string;
  quote: string;
  text: string;
  /** False when the plan has changed since. */
  current: boolean;
};

/** `author` is null when the agent speaks. */
export type PlanMessage = { author: string | null; text: string; current: boolean };

export type PlanTalk = {
  runId: string;
  ticketId: string;
  title: string;
  /** The whole plan in Markdown. The same text is in the file on the ticket. */
  text: string;
  planHash: string;
  /** True while the run waits for a person's approval of this plan. */
  open: boolean;
  comments: PlanComment[];
  chat: PlanMessage[];
  /** True while the agent owes an answer. */
  answering: boolean;
  may: { talk: boolean; revise: boolean; approve: boolean };
};

/** `planHash` is the plan the person was reading. A remark on an older plan is refused. */
export type NewComment = { planHash: string; section: string; quote: string; text: string };
export type NewMessage = { planHash: string; text: string };
/** Asks for a new plan that takes in every comment and the whole chat on this one. */
export type NewPlan = { planHash: string };
