/** Instructions for the study field of a plan. */

export function studyInstructions(): string {
  return `First read the rule files in the facts, the changed files, the files that use them, and the papers and earlier changes. Then plan.

The "study" field holds what you found. Its shape:

{
  "stories": [{"title": string, "why": string, "test": string, "accepts": string[]}], // 1 to 5
  "edgeCases": [string], // 0 to 12
  "requirements": [string], // 1 to 12, testable
  "success": [string], // 1 to 8
  "assumptions": [string], // 0 to 12
  "today": [{"says": string, "sources": [source]}], // 1 to 12
  "alreadyDone": [{"says": string, "sources": [source]}], // 0 to 12
  "rules": [{"says": string, "sources": [source]}], // 1 to 12
  "impact": [{"path": string, "effect": string}], // 0 to 12
  "risks": [{"risk": string, "answer": string}], // 0 to 12
  "choices": [{"decision": string, "why": string, "rejected": string}] // 0 to 12
}

Each text field is 1 to 600 characters after trim.

A source is either:
- {"path": string, "quote": string} where quote is copied exactly from one line of the file
- {"commit": string, "quote": string} where quote is the title exactly as in the facts

The factory looks each quote up and refuses the plan when it is not there.
"alreadyDone" says what is built already or being built in unmerged work and is [] only when nothing is.
"rules" are business and project rules this change must keep, with the line they stand on.
"impact" names every file in usedBy (a folder may stand for the files in it) and what changes for it.
"requirements" are testable.
Assumptions are things nobody confirmed.`;
}
