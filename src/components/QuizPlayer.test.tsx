// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QuizPlayer } from './QuizPlayer';
import { QuizSet } from '../types';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));
afterEach(cleanup);

const quiz: QuizSet = {
  id: 'quiz-test',
  topicId: 'arrays',
  title: 'Test',
  subtitle: '',
  questionCount: 2,
  difficulty: 'Beginner',
  questions: [
    { id: 'q1', question: 'Q one?', options: ['right one', 'wrong one'], correctIndex: 0, explanation: '' },
    { id: 'q2', question: 'Q two?', options: ['wrong two', 'right two'], correctIndex: 1, explanation: '' },
  ],
};

function play(answers: string[]) {
  const onCompleteQuiz = vi.fn();
  render(<QuizPlayer quizSet={quiz} onClose={() => {}} onCompleteQuiz={onCompleteQuiz} onAddXp={() => {}} />);
  answers.forEach((answer, i) => {
    fireEvent.click(screen.getByText(answer));
    fireEvent.click(screen.getByText(i === answers.length - 1 ? 'Finish Quiz' : 'Continue'));
  });
  return onCompleteQuiz;
}

describe('QuizPlayer score (defect 17: last correct answer counted twice)', () => {
  it('reports 2 of 2 when every answer is right, not 3 of 2', () => {
    expect(play(['right one', 'right two'])).toHaveBeenCalledWith('quiz-test', 2, 2);
  });

  it('reports 1 of 2 when only the last answer is right', () => {
    expect(play(['wrong one', 'right two'])).toHaveBeenCalledWith('quiz-test', 1, 2);
  });

  it('reports 0 of 2 when every answer is wrong', () => {
    expect(play(['wrong one', 'wrong two'])).toHaveBeenCalledWith('quiz-test', 0, 2);
  });
});
