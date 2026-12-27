/** Reads and validates a PlanStudy from the agent's JSON, with strict limits. */

import { z } from 'zod';
import type { Finding, Impact, PlanStudy, Source, Story } from '#contracts/handoff/plan-study.ts';

const FileSourceSchema = z.object({
  path: z.string(),
  line: z.number().int().nonnegative().optional().default(0),
  quote: z.string(),
});

const CommitSourceSchema = z.object({
  commit: z.string(),
  quote: z.string(),
});

const SourceSchema: z.ZodType<Source> = z.union([FileSourceSchema, CommitSourceSchema]);

const FindingSchema: z.ZodType<Finding> = z.object({
  says: z.string(),
  sources: z.array(SourceSchema),
});

const StorySchema: z.ZodType<Story> = z.object({
  title: z.string(),
  why: z.string(),
  test: z.string(),
  accepts: z.array(z.string()),
});

const ImpactSchema: z.ZodType<Impact> = z.object({
  path: z.string(),
  effect: z.string(),
});

const text1to600 = z.string().trim().min(1).max(600);

const PlanStudySchema: z.ZodType<PlanStudy> = z.object({
  stories: z.array(StorySchema).min(1).max(5),
  edgeCases: z.array(text1to600).max(12),
  requirements: z.array(text1to600).min(1).max(12),
  success: z.array(text1to600).min(1).max(8),
  assumptions: z.array(text1to600).max(12),
  today: z.array(FindingSchema).min(1).max(12),
  alreadyDone: z.array(FindingSchema).max(12),
  rules: z.array(FindingSchema).min(1).max(12),
  impact: z.array(ImpactSchema).max(12),
  risks: z.array(z.object({ risk: text1to600, answer: text1to600 })).max(12),
  choices: z
    .array(z.object({ decision: text1to600, why: text1to600, rejected: text1to600 }))
    .max(12),
});

export function readStudy(value: unknown): PlanStudy {
  try {
    return PlanStudySchema.parse(value);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      if (!issue) throw new Error('Invalid study');
      const path = issue.path.join('.');
      if (issue.code === 'too_small') {
        const min = 'minimum' in issue ? issue.minimum : 0;
        const max = 'maximum' in issue && issue.maximum !== undefined ? issue.maximum : 12;
        throw new Error(`"${path || 'study'}" must hold ${min} to ${max} entries`);
      }
      if (issue.code === 'too_big') {
        const max = 'maximum' in issue ? issue.maximum : 12;
        throw new Error(`"${path || 'study'}" must hold 0 to ${max} entries`);
      }
      throw new Error(`"${path || 'study'}" is ${issue.message}`);
    }
    throw error;
  }
}
