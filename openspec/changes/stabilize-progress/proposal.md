# Proposal: stabilize progress and streaks (v0.1)

## Why
Learners lose streaks, daily tasks and badges, and perfect quiz scores never count as perfect.
Root causes (see the review doc): progress had three uncoordinated sources of truth, writes ran
inside React state updaters, the auth listener reloaded progress on every token refresh, dates
were computed in UTC, and quiz scoring double-counted the last answer. There were no tests.

## What changes
- All progress rules move to pure functions in `src/lib/progress.ts`, covered by unit tests.
- Supabase owns saved progress. The browser state is a cache; one throttled effect writes it,
  only after that user's saved progress has loaded.
- The auth listener loads a user's progress once per sign-in, never on token refresh.
- Dates use the learner's local calendar day.
- Every progress field is saved (migration adds the missing columns).
- New visitors start at zero instead of fake demo progress.
- Quiz score counts each answer once. Quiz XP is awarded once.
- Topic complete toggling cannot farm XP. Streak refill costs what it says and only repairs a broken streak.
- `/practice` and "Code Practice" lead to real screens instead of a 404 or the home page.

## Out of scope
Report-a-problem button, relabelling Ask AI, hiding the simulated payment, bundle size. Next change.
