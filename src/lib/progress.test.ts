import { describe, expect, it } from 'vitest';
import {
  REFILL_COST,
  applyTaskProgress,
  canRefillStreak,
  createEmptyProgress,
  daysBetween,
  fromRow,
  localDateKey,
  nextStreak,
  refillStreak,
  toRow,
  toggleTopicComplete,
} from './progress';

const base = (over = {}) => ({ ...createEmptyProgress('2026-12-14'), ...over });

describe('localDateKey (defect 4: UTC dates)', () => {
  it('uses the local calendar day, not the UTC day', () => {
    // 00:30 local on 15 Dec. In IST the UTC date is still 14 Dec.
    const d = new Date(2026, 11, 15, 0, 30);
    expect(localDateKey(d)).toBe('2026-12-15');
  });
});

describe('daysBetween', () => {
  it.each([
    ['2026-12-14', '2026-12-14', 0],
    ['2026-12-14', '2026-12-15', 1],
    ['2026-11-30', '2026-12-01', 1],
    ['2026-12-31', '2027-01-01', 1],
    ['2028-02-28', '2028-03-01', 2],
    ['2026-12-10', '2026-12-14', 4],
  ])('%s -> %s = %i', (a, b, n) => expect(daysBetween(a, b)).toBe(n));
});

describe('nextStreak', () => {
  it.each([
    [0, '', '2026-12-14', 1, 'first ever activity'],
    [3, '2026-12-14', '2026-12-14', 3, 'same day keeps the streak'],
    [0, '2026-12-14', '2026-12-14', 1, 'same day with a zero streak counts today'],
    [3, '2026-12-13', '2026-12-14', 4, 'next day extends it'],
    [3, '2026-11-30', '2026-12-01', 4, 'across a month end'],
    [3, '2026-12-12', '2026-12-14', 1, 'a missed day resets it'],
    [3, '2026-12-15', '2026-12-14', 1, 'clock moved backwards resets it'],
  ])('%i days, last %s, today %s -> %i (%s)', (streak, last, today, want) => {
    expect(nextStreak(streak, last, today)).toBe(want);
  });
});

describe('applyTaskProgress', () => {
  it('starts a streak on the first task of a new learner', () => {
    const next = applyTaskProgress(base(), 'read', 1, '2026-12-14');
    expect(next.streakDays).toBe(1);
    expect(next.lastActiveDate).toBe('2026-12-14');
    expect(next.dailyTasks.find(t => t.type === 'read')?.completed).toBe(true);
  });

  it('returns the same object when nothing changes, so no write is triggered', () => {
    const once = applyTaskProgress(base(), 'read', 1, '2026-12-14');
    expect(applyTaskProgress(once, 'read', 1, '2026-12-14')).toBe(once);
  });

  it('resets daily tasks on a new day', () => {
    const day1 = applyTaskProgress(base(), 'read', 1, '2026-12-14');
    const day2 = applyTaskProgress(day1, 'quiz', 1, '2026-12-15');
    expect(day2.dailyTasks.find(t => t.type === 'read')?.completed).toBe(false);
    expect(day2.dailyTasks.find(t => t.type === 'quiz')?.completed).toBe(true);
    expect(day2.streakDays).toBe(2);
  });

  it('adds one monthly point when the last task of the day completes', () => {
    let p = base();
    p = applyTaskProgress(p, 'read', 1, '2026-12-14');
    p = applyTaskProgress(p, 'quiz', 1, '2026-12-14');
    expect(p.monthlyPoints).toBe(0);
    p = applyTaskProgress(p, 'time', 420, '2026-12-14');
    expect(p.monthlyPoints).toBe(1);
    expect(applyTaskProgress(p, 'time', 1, '2026-12-14').monthlyPoints).toBe(1);
  });
});

describe('streak refill (defect 9: needed 500 XP, charged 200)', () => {
  const broken = base({ streakDays: 5, lastActiveDate: '2026-12-11', xp: REFILL_COST });

  it('is allowed with exactly the advertised cost once the streak is broken', () => {
    expect(canRefillStreak(broken, '2026-12-14')).toBe(true);
    const next = refillStreak(broken, '2026-12-14');
    expect(next.xp).toBe(0);
    expect(next.lastActiveDate).toBe('2026-12-13');
    expect(applyTaskProgress(next, 'read', 1, '2026-12-14').streakDays).toBe(6);
  });

  it('is refused while the streak is still alive, so it cannot inflate a streak', () => {
    const alive = { ...broken, lastActiveDate: '2026-12-13' };
    expect(refillStreak(alive, '2026-12-14')).toBe(alive);
  });

  it('is refused without enough XP', () => {
    expect(canRefillStreak({ ...broken, xp: REFILL_COST - 1 }, '2026-12-14')).toBe(false);
  });
});

describe('toggleTopicComplete (defect 8: XP farm)', () => {
  it('gives no net XP for un-marking and re-marking', () => {
    const p0 = base({ xp: 100 });
    const p1 = toggleTopicComplete(p0, 'arrays');
    expect(p1.xp).toBe(150);
    const p2 = toggleTopicComplete(toggleTopicComplete(p1, 'arrays'), 'arrays');
    expect(p2.xp).toBe(150);
    expect(p2.completedTopics).toEqual(['arrays']);
  });
});

describe('toRow / fromRow (defects 1 and 2: fields never saved)', () => {
  it('round-trips every progress field', () => {
    let p = base({ xp: 70, unlockedBadges: ['badge-first-step'], monthlyPoints: 3, streakDays: 2 });
    p = applyTaskProgress(p, 'read', 1, '2026-12-14');
    p = { ...p, quizScores: { q1: { score: 7, total: 7, percentage: 100 } }, completedTopics: ['arrays'] };
    expect(fromRow(toRow(p, 'u1'), '2026-12-14')).toEqual(p);
  });

  it('writes daily tasks, monthly points, task date and badges', () => {
    const row = toRow(base({ unlockedBadges: ['b'] }), 'u1');
    expect(row).toMatchObject({ unlocked_badges: ['b'], monthly_points: 0, last_task_date: '2026-12-14' });
    expect(row.daily_tasks).toHaveLength(3);
  });

  it('maps every UserProgress key', () => {
    const keys = Object.keys(base()).sort();
    const row = toRow(base(), 'u1');
    expect(Object.keys(row).length).toBe(keys.length + 2); // + user_id, updated_at
  });
});

describe('new learner (defect 5: fake demo progress)', () => {
  it('starts with no streak, XP or badges', () => {
    expect(base()).toMatchObject({ streakDays: 0, xp: 0, unlockedBadges: [], completedTopics: [] });
  });
});
