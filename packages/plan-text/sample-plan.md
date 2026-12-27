# Plan for V1-900: Round the total

## Summary

Round once

**Goal**: People see cents

## User Scenarios & Testing

### User Story 1 - See a rounded total (Priority: P1)

**Why this priority**: People pay this amount

**Independent Test**: Add 0.1 and 0.2

**Acceptance Scenarios**:

1. **Given** 0.1 and 0.2, **When** they are added, **Then** the total is 0.30

### Edge Cases

- A negative amount

## Requirements

### Functional Requirements

- **FR-001**: The total has two decimals

## Success Criteria

### Measurable Outcomes

- **SC-001**: 0.1 + 0.2 shows 0.30

## Assumptions

- One currency

## What the code does today

- The total is not rounded
  - `src/a.ts:3`: `return a + b;`

## What is already done

None found.

## Constitution Check

These are the project's own rules that this change must keep.

- Money shows two decimals
  - `src/a.ts:3`: `return a + b;`

## What else this touches

None found.

## Risks

- **Risk**: A half cent goes the wrong way
  - **Answer**: Test 0.005

## Choices made

- **Decision**: Round at the end
  - **Why**: One place
  - **Not chosen**: Round each part: errors add up

## Tasks

- [ ] T001 Round it
- [ ] T002 Use it

## Files that may change

- `src/a.ts`
