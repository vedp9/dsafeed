-- v0.1 stabilize-progress: the app now saves every progress field.
-- Before this, daily_tasks, monthly_points, last_task_date and unlocked_badges were
-- read by the app but never written, so they reset on every reload or login.
-- Idempotent: safe to run more than once. Run BEFORE deploying the app change,
-- otherwise saves fail with "column does not exist".

alter table public.user_progress add column if not exists daily_tasks jsonb not null default '[]'::jsonb;
alter table public.user_progress add column if not exists monthly_points integer not null default 0;
alter table public.user_progress add column if not exists last_task_date date;
alter table public.user_progress add column if not exists unlocked_badges jsonb not null default '[]'::jsonb;

-- New learners have no active day yet; the app writes null until their first activity.
alter table public.user_progress alter column last_active_date drop not null;
