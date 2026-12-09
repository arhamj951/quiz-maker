import { describe, expect, it } from 'vitest';
import { locate, validateQuiz } from '../src/lib/quiz';
import { SAMPLE } from '../src/sample';

const good = {
  question: 'What does a layer of grey liquid on a starter mean?',
  options: ['It is hungry', 'It has gone bad', 'It is ready to bake', 'It is too cold'],
  answer: 0,
  why: 'The text says grey liquid means the starter is hungry.',
  evidence: 'often called hooch, means the starter is hungry',
};

describe('validateQuiz', () => {
  it('keeps a well-formed question whose quote is in the text', () => {
    expect(validateQuiz({ questions: [good] }, SAMPLE, 5).questions).toHaveLength(1);
  });

  it('tolerates curly quotes and punctuation differences in the evidence', () => {
    const q = { ...good, evidence: '“Often called hooch — means the starter is hungry.”' };
    expect(validateQuiz({ questions: [q] }, SAMPLE, 5).questions).toHaveLength(1);
  });

  it('drops questions it cannot trust and says why', () => {
    const bad = [
      { ...good, evidence: 'starters love jazz music' },
      { ...good, question: 'Q2', options: ['a', 'b', 'c'] },
      { ...good, question: 'Q3', answer: 4 },
      { ...good, question: 'Q4', options: ['A', 'a', 'b', 'c'] },
      { ...good, question: 'Q5', options: ['x', 'y', 'z', 'All of the above'] },
      good,
      good,
    ];
    const r = validateQuiz({ questions: bad }, SAMPLE, 10);
    expect(r.questions).toHaveLength(1);
    expect(r.dropped.map((d) => d.reason)).toEqual([
      "its quote isn't in the text", 'needs exactly 4 options', 'answer is not one of the options',
      'two options are the same', 'uses "all/none of the above"', 'duplicate question',
    ]);
  });

  it('stops at the requested number of questions', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ ...good, question: `Question ${i}` }));
    expect(validateQuiz({ questions: many }, SAMPLE, 3).questions).toHaveLength(3);
  });

  it('rejects a reply with no questions list', () => {
    expect(() => validateQuiz({ nope: [] }, SAMPLE, 3)).toThrow();
  });
});

describe('locate', () => {
  it('finds the original span of a normalised quote', () => {
    const [a, b] = locate(SAMPLE, 'IF IT FLOATS there is enough gas')!;
    expect(SAMPLE.slice(a, b)).toBe('if it floats, there is enough gas');
  });
});
