import { describe, expect, it } from 'vitest';
import { DSA_TOPICS, QUIZ_SETS } from './dsaData';

describe('quiz bank integrity (defect 10)', () => {
  it.each(QUIZ_SETS.map(s => [s.id, s] as const))('%s is consistent', (_id, set) => {
    expect(set.questionCount).toBe(set.questions.length);
    expect(DSA_TOPICS.some(t => t.id === set.topicId)).toBe(true);
    for (const q of set.questions) {
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
  });

  it('has unique question ids', () => {
    const ids = QUIZ_SETS.flatMap(s => s.questions.map(q => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
