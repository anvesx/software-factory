/** What the plan page sends when a person submits all their highlight comments at once. */

type PlanSendComment = { section: string; quote: string; text: string };

export type PlanSendRequest = {
  planHash: string;
  /** A UUID made once per attempt set. Sending it again stores nothing new. */
  batchId: string;
  /** 1 to 20 comments. */
  comments: PlanSendComment[];
  /** What the person says in chat. '' is allowed, at most 4000 characters. */
  note: string;
};

/** `repeated` is true when this `batchId` was already stored. */
export type PlanSendResponse = { ok: true; repeated: boolean };
