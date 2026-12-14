# Progress: delta for stabilize-progress

## ADDED Requirements

### Requirement: Streak counts local calendar days
The app SHALL count streak days by the learner's local calendar date.

#### Scenario: Practice just after local midnight in India
- **WHEN** a learner in IST was active on 14 Dec and practises at 00:30 on 15 Dec
- **THEN** the streak increases by 1 and the last active date is 15 Dec

#### Scenario: Missed day
- **WHEN** the last active date is two or more days before today
- **THEN** the next activity sets the streak to 1

### Requirement: Saved progress is complete and never overwritten by stale data
The app SHALL save every progress field, and SHALL NOT replace in-memory progress with server data except at sign-in.

#### Scenario: Reload keeps daily tasks and badges
- **WHEN** a learner completes a daily task, unlocks a badge and reloads on another device
- **THEN** the task, monthly points and badge are still there

#### Scenario: Token refresh
- **WHEN** Supabase refreshes the session token
- **THEN** progress is neither reloaded nor overwritten

#### Scenario: Load fails
- **WHEN** reading saved progress fails
- **THEN** nothing is written for that user in this session

### Requirement: Quiz score is exact
The quiz SHALL report one point per correct answer.

#### Scenario: All answers correct
- **WHEN** a learner answers every question of a 7-question quiz correctly
- **THEN** the score is 7 of 7 (100%)

### Requirement: XP cannot be farmed
#### Scenario: Toggle topic completion
- **WHEN** a learner marks, un-marks and re-marks a topic complete
- **THEN** they hold exactly 50 XP more than before

#### Scenario: Streak refill
- **WHEN** a learner whose streak broke has at least 200 XP and buys a refill
- **THEN** 200 XP is deducted and the streak continues with today's activity
- **WHEN** the streak is still alive
- **THEN** the refill is not offered
