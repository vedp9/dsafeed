# Design

- `src/lib/progress.ts`: pure functions, no React, no clock reads except a `today` argument
  (`localDateKey()` at call sites). `toRow`/`fromRow` map every field; a test fails if a field is unmapped.
- `App.tsx`: `onAuthStateChange` is the only auth entry (it emits `INITIAL_SESSION`); its Supabase
  calls run in `setTimeout(…, 0)` per Supabase's guidance. `loadingUserIdRef` makes repeat events no-ops.
  `hydratedUserId` gates writes. One effect schedules at most one upsert per 5 s using the latest
  progress (refs, not closures); flushes on tab hide and before sign-out; cancels on sign-out.
- localStorage key renamed to `app_userProgress_v2` so cached fake demo progress is dropped.
- Deploy order: run `supabase/migrations/20261214000000_progress_all_fields.sql`, then deploy.
