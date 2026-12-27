/** Writes the study behind a plan in the shape of the Spec Kit templates, one section after the other. */
import type { Finding, PlanStudy, Story } from '#contracts/handoff/plan-study.ts';
import { formatFinding } from './parts/findings-text.ts';
import type { PlanParts } from './plan-text.ts';

const RULES_INTRO = "These are the project's own rules that this change must keep.\n\n";

export function studyText({ plan, goal, cause }: PlanParts, study: PlanStudy): string[] {
  return [
    `## Summary\n\n${plan.summary}\n`,
    ...(goal ? [`**Goal**: ${goal}\n`] : []),
    ...(cause ? [`**Cause**: ${cause}\n`] : []),
    `## User Scenarios & Testing\n\n${study.stories.map(storyText).join('\n')}`,
    `### Edge Cases\n\n${list(study.edgeCases.map(bullet))}`,
    `## Requirements\n\n### Functional Requirements\n\n${list(study.requirements.map(numbered('FR')))}`,
    `## Success Criteria\n\n### Measurable Outcomes\n\n${list(study.success.map(numbered('SC')))}`,
    `## Assumptions\n\n${list(study.assumptions.map(bullet))}`,
    `## What the code does today\n\n${findings(study.today)}`,
    `## What is already done\n\n${findings(study.alreadyDone)}`,
    `## Constitution Check\n\n${RULES_INTRO}${findings(study.rules)}`,
    `## What else this touches\n\n${list(study.impact.map((i) => `- \`${i.path}\`: ${i.effect}`))}`,
    `## Risks\n\n${list(study.risks.map(riskText), '\n\n')}`,
    `## Choices made\n\n${list(study.choices.map(choiceText), '\n\n')}`,
    `## Tasks\n\n${list(plan.steps.map((step, index) => `- [ ] T${number(index)} ${step}`))}`,
    `## Files that may change\n\n${plan.paths.map((path) => `- \`${path}\``).join('\n')}`,
  ];
}

const riskText = ({ risk, answer }: PlanStudy['risks'][number]) =>
  `- **Risk**: ${risk}\n  - **Answer**: ${answer}`;

const choiceText = ({ decision, why, rejected }: PlanStudy['choices'][number]) =>
  `- **Decision**: ${decision}\n  - **Why**: ${why}\n  - **Not chosen**: ${rejected}`;

const findings = (all: Finding[]) =>
  all.length === 0 ? 'None found.\n' : all.map((f) => formatFinding(f.says, f.sources)).join('\n');

function storyText(story: Story, index: number): string {
  const place = index + 1;
  return [
    `### User Story ${place} - ${story.title} (Priority: P${place})\n`,
    `**Why this priority**: ${story.why}\n`,
    `**Independent Test**: ${story.test}\n`,
    `**Acceptance Scenarios**:\n`,
    list(story.accepts.map((scenario) => `1. ${withBoldWords(scenario)}`)),
  ].join('\n');
}

const withBoldWords = (scenario: string) =>
  scenario.replace(/(^|,\s*)(Given|When|Then)\b/g, '$1**$2**');

/** An empty part says so, so a reader never wonders whether it was forgotten. */
const list = (items: string[], between = '\n') =>
  items.length === 0 ? 'None found.\n' : `${items.join(between)}\n`;

const bullet = (text: string) => `- ${text}`;
const number = (index: number) => String(index + 1).padStart(3, '0');
const numbered = (kind: string) => (text: string, index: number) =>
  `- **${kind}-${number(index)}**: ${text}`;
