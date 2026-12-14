// Pure progress, streak and persistence logic. No React, no Supabase, no clock
// reads except through the `today` arguments, so every rule here is unit tested
// in progress.test.ts.
import { DailyTask, DsaCategory, UserProgress } from '../types';

export const REFILL_COST = 200;
export const TOPIC_COMPLETE_XP = 50;

/** The learner's calendar day as YYYY-MM-DD, in their own time zone (not UTC). */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole calendar days from one YYYY-MM-DD key to another. Independent of time zone. */
export function daysBetween(fromKey: string, toKey: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(toKey) - toUtc(fromKey)) / 86_400_000);
}

export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + days));
  return shifted.toISOString().slice(0, 10);
}

export function generateDailyTasks(): DailyTask[] {
  return [
    { id: 'task-time', description: 'Spend 7 minutes learning', type: 'time', target: 420, progress: 0, completed: false },
    { id: 'task-read', description: 'Read a DSA concept', type: 'read', target: 1, progress: 0, completed: false },
    { id: 'task-quiz', description: 'Complete a Quiz', type: 'quiz', target: 1, progress: 0, completed: false },
  ];
}

/** A brand-new learner: no streak, no XP. lastActiveDate is empty until they first practise. */
export function createEmptyProgress(today: string): UserProgress {
  return {
    streakDays: 0,
    lastActiveDate: '',
    xp: 0,
    completedTopics: [],
    quizScores: {},
    completedExercises: [],
    unlockedBadges: [],
    topicProgress: {},
    dailyTasks: generateDailyTasks(),
    monthlyPoints: 0,
    lastTaskDate: today,
  };
}

/** Streak after the learner does something on `today`. */
export function nextStreak(streakDays: number, lastActiveDate: string, today: string): number {
  if (!lastActiveDate) return 1;
  const gap = daysBetween(lastActiveDate, today);
  if (gap === 0) return Math.max(streakDays, 1);
  if (gap === 1) return streakDays + 1;
  return 1; // missed a day, or the clock moved backwards
}

/** Records progress on a daily task and counts the day toward the streak. Returns `prev` when nothing changed. */
export function applyTaskProgress(
  prev: UserProgress,
  taskType: DailyTask['type'],
  amount: number,
  today: string,
): UserProgress {
  const streakDays = nextStreak(prev.streakDays, prev.lastActiveDate, today);
  const streakChanged = streakDays !== prev.streakDays || prev.lastActiveDate !== today;

  const isNewDay = prev.lastTaskDate !== today;
  const tasks = isNewDay || !prev.dailyTasks?.length ? generateDailyTasks() : prev.dailyTasks;
  const allDoneBefore = tasks.every(t => t.completed);

  let tasksChanged = false;
  const dailyTasks = tasks.map(t => {
    if (t.type !== taskType || t.completed) return t;
    const progress = Math.min(t.progress + amount, t.target);
    if (progress === t.progress) return t;
    tasksChanged = true;
    return { ...t, progress, completed: progress >= t.target };
  });

  if (!streakChanged && !tasksChanged && !isNewDay) return prev;

  const allDoneNow = dailyTasks.every(t => t.completed);
  return {
    ...prev,
    streakDays,
    lastActiveDate: today,
    dailyTasks,
    monthlyPoints: prev.monthlyPoints + (!allDoneBefore && allDoneNow ? 1 : 0),
    lastTaskDate: today,
  };
}

/** A refill saves a streak that broke by missing one or more days. */
export function canRefillStreak(p: UserProgress, today: string): boolean {
  if (p.streakDays <= 0 || !p.lastActiveDate) return false;
  return daysBetween(p.lastActiveDate, today) >= 2 && p.xp >= REFILL_COST;
}

export function refillStreak(prev: UserProgress, today: string): UserProgress {
  if (!canRefillStreak(prev, today)) return prev;
  return { ...prev, xp: prev.xp - REFILL_COST, lastActiveDate: shiftDateKey(today, -1) };
}

/** Marking a topic complete grants XP; un-marking takes the same XP back, so toggling cannot farm XP. */
export function toggleTopicComplete(prev: UserProgress, topicId: DsaCategory): UserProgress {
  const wasComplete = prev.completedTopics.includes(topicId);
  return {
    ...prev,
    xp: Math.max(0, prev.xp + (wasComplete ? -TOPIC_COMPLETE_XP : TOPIC_COMPLETE_XP)),
    completedTopics: wasComplete
      ? prev.completedTopics.filter(id => id !== topicId)
      : [...prev.completedTopics, topicId],
    topicProgress: { ...prev.topicProgress, [topicId]: wasComplete ? 0 : 100 },
  };
}

/** Shape of a row in the Supabase `user_progress` table. */
export interface ProgressRow {
  user_id: string;
  streak_days: number;
  last_active_date: string | null;
  xp: number;
  completed_topics: string[];
  quiz_scores: UserProgress['quizScores'];
  completed_exercises: string[];
  topic_progress: UserProgress['topicProgress'];
  unlocked_badges: string[];
  daily_tasks: DailyTask[];
  monthly_points: number;
  last_task_date: string | null;
  updated_at: string;
}

/** Every UserProgress field is written. progress.test.ts fails if a field is added and not mapped. */
export function toRow(p: UserProgress, userId: string, now: Date = new Date()): ProgressRow {
  return {
    user_id: userId,
    streak_days: p.streakDays,
    last_active_date: p.lastActiveDate || null,
    xp: p.xp,
    completed_topics: p.completedTopics,
    quiz_scores: p.quizScores,
    completed_exercises: p.completedExercises,
    topic_progress: p.topicProgress,
    unlocked_badges: p.unlockedBadges,
    daily_tasks: p.dailyTasks,
    monthly_points: p.monthlyPoints,
    last_task_date: p.lastTaskDate || null,
    updated_at: now.toISOString(),
  };
}

export function fromRow(row: Partial<ProgressRow>, today: string): UserProgress {
  return {
    streakDays: row.streak_days ?? 0,
    lastActiveDate: row.last_active_date ?? '',
    xp: row.xp ?? 0,
    completedTopics: (row.completed_topics ?? []) as DsaCategory[],
    quizScores: row.quiz_scores ?? {},
    completedExercises: row.completed_exercises ?? [],
    unlockedBadges: row.unlocked_badges ?? [],
    topicProgress: row.topic_progress ?? {},
    dailyTasks: row.daily_tasks?.length ? row.daily_tasks : generateDailyTasks(),
    monthlyPoints: row.monthly_points ?? 0,
    lastTaskDate: row.last_task_date ?? today,
  };
}

