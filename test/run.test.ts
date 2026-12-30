import { describe, expect, it } from 'vitest';
import { advance, answer, currentQuestion, missedQuestions, retryMissed, scoreRun, startRun, type Run } from '../src/lib/run';
import { SAMPLES } from '../src/samples';

const qs = SAMPLES[0]!.quiz.questions.slice(0, 3);
const right = (r: Run) => answer(r, currentQuestion(r, qs)!.answer);
const wrong = (r: Run) => answer(r, (currentQuestion(r, qs)!.answer + 1) % 4);

describe('taking a quiz', () => {
  it('needs an answer before moving on, and the first answer is final', () => {
    const start = startRun(qs);
    expect(advance(start)).toBe(start);
    const picked = wrong(start);
    expect(answer(picked, qs[0]!.answer)).toBe(picked);
    expect(currentQuestion(advance(picked), qs)).toBe(qs[1]);
  });

  it('scores the run, then asks only the missed questions again', () => {
    const end = advance(wrong(advance(right(advance(wrong(startRun(qs)))))));
    expect(end.done).toBe(true);
    expect(currentQuestion(end, qs)).toBeUndefined();
    expect(scoreRun(end, qs)).toEqual({ right: 1, total: 3 });
    expect(missedQuestions(end, qs)).toEqual([qs[0], qs[2]]);

    const again = retryMissed(end, qs);
    expect(again).toMatchObject({ order: [qs[0]!.id, qs[2]!.id], retry: true, done: false, picks: {} });
    expect(scoreRun(advance(right(advance(right(again)))), qs)).toEqual({ right: 2, total: 2 });
  });

  it('does nothing with an empty quiz', () => {
    const empty = startRun([]);
    expect(answer(empty, 0)).toBe(empty);
    expect(advance(empty)).toBe(empty);
    expect(currentQuestion(empty, [])).toBeUndefined();
  });
});
