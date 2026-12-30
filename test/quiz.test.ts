import { describe, expect, it } from 'vitest';
import { checkQuote, excerpt, findFault, locate, normalize, validateQuiz } from '../src/lib/quiz';
import { SAMPLES } from '../src/samples';

const SAMPLE = SAMPLES[0]!.quiz.source;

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

  it('only matches whole words', () => {
    expect(locate('Heat is good for bread. We eat is wrong.', 'eat is good for')).toBeNull();
    expect(locate('It sees hot dogs, then a hot dog stand.', 'a hot dog')).toEqual([23, 32]);
  });

  it('keeps its place around emoji and letters that grow when lowercased', () => {
    const text = '🍞 İstanbul bread 😀 is baked — every single day.';
    const [a, b] = locate(text, 'is baked every single day')!;
    expect(text.slice(a, b)).toBe('is baked — every single day');
  });

  it('normalises a quote the same way as the text around it', () => {
    expect(normalize('  “Hello,”   it’s ME! ')).toBe("hello it's me");
    expect(locate('ΟΔΟΣ ΜΟΥ ΕΔΩ', 'οδοσ μου εδω')).toEqual([0, 12]);
  });
});

describe('checkQuote', () => {
  it('tells a real quote from a short one and a made-up one', () => {
    expect(checkQuote(SAMPLE, 'Feeding is what keeps a starter healthy.')).toBe('found');
    expect(checkQuote(SAMPLE, 'sourdough starter')).toBe('short');
    expect(checkQuote(SAMPLE, '')).toBe('short');
    expect(checkQuote(SAMPLE, 'starters love jazz music')).toBe('missing');
    expect(checkQuote('', 'any three words')).toBe('missing');
  });
});

describe('excerpt', () => {
  it('shows the quote in its own paragraph', () => {
    expect(excerpt('Title\nOne two three four.\nNext', 'two three four')).toEqual({ before: 'One ', match: 'two three four', after: '.' });
  });
  it('cuts long surroundings at a word', () => {
    const r = excerpt(`${'before '.repeat(40)}the quoted words here${' after'.repeat(40)}`, 'the quoted words here', 20)!;
    expect(r).toEqual({ before: '…before before ', match: 'the quoted words here', after: ' after after after…' });
  });
  it('is null when the quote is missing', () => expect(excerpt('abc', 'not in there')).toBeNull());
});

describe('findFault', () => {
  it('accepts options made only of symbols when they differ', () => {
    expect(findFault({ ...good, options: ['+', '-', '×', '÷'] })).toBeNull();
    expect(findFault({ ...good, options: ['+', '+', '×', '÷'] })).toBe('two options are the same');
  });
  it('copes with things that are not questions', () => {
    expect(findFault(null)).toBe('no question text');
    expect(findFault({ question: 'Hm?', options: 'abcd' as never })).toBe('needs exactly 4 options');
  });
});

describe('samples', () => {
  it.each(SAMPLES)('$label passes every check the AI has to pass', ({ quiz }) => {
    const r = validateQuiz({ questions: quiz.questions }, quiz.source, 50);
    expect(r.dropped).toEqual([]);
    expect(r.questions).toHaveLength(5);
  });
});
