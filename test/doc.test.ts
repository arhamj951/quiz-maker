import { describe, expect, it } from 'vitest';
import { betterScore, editQuiz, findSame, moveQuestion, newQuiz, putQuestion, readQuiz, removeQuestion, titleOf, upsert, verifiedCount } from '../src/lib/doc';
import { SAMPLES } from '../src/samples';

const sample = SAMPLES[0]!.quiz;
const own = () => ({ ...newQuiz(sample.source, sample.questions), best: { right: 4, total: 5 } });

describe('editing', () => {
  it('turns an edited sample into a separate copy', () => {
    const edited = editQuiz(sample, { title: 'Mine' });
    expect(edited.id).not.toBe(sample.id);
    expect(sample.title).toBe('Keeping a sourdough starter alive');
  });

  it('keeps the best score for title, article and order changes, and clears it when the test changes', () => {
    const q = own();
    expect(editQuiz(q, { title: 'New' }).best).toEqual(q.best);
    expect(editQuiz(q, { source: 'Other' }).best).toEqual(q.best);
    expect(editQuiz(q, { questions: moveQuestion(q.questions, q.questions[0]!.id, 1) }).best).toEqual(q.best);
    expect(editQuiz(q, { questions: q.questions.map((x) => ({ ...x, why: 'Because' })) }).best).toEqual(q.best);
    expect(editQuiz(q, { questions: putQuestion(q.questions, { ...q.questions[0]!, answer: 3 }) }).best).toBeNull();
    expect(editQuiz(q, { questions: removeQuestion(q.questions, q.questions[0]!.id) }).best).toBeNull();
  });

  it('re-checks quotes when the article changes', () => {
    expect(verifiedCount(sample.source, sample.questions)).toBe(5);
    expect(verifiedCount(sample.source.replace('if it floats', 'if it sinks'), sample.questions)).toBe(4);
    expect(verifiedCount('', sample.questions)).toBe(0);
  });

  it('moves, replaces and adds questions without going past the ends', () => {
    const list = sample.questions;
    const ids = (l: typeof list) => l.map((q) => q.id.slice(-1)).join('');
    expect(ids(moveQuestion(list, list[1]!.id, -1))).toBe('21345');
    expect(moveQuestion(list, list[0]!.id, -1)).toBe(list);
    expect(moveQuestion(list, list[4]!.id, 1)).toBe(list);
    expect(putQuestion(list, { ...list[2]!, question: 'Changed?' })[2]!.question).toBe('Changed?');
    expect(putQuestion(list, { ...list[2]!, id: 'new' })).toHaveLength(6);
  });
});

describe('library helpers', () => {
  it('keeps the better share of right answers', () => {
    expect(betterScore(null, { right: 1, total: 5 })).toEqual({ right: 1, total: 5 });
    expect(betterScore({ right: 4, total: 5 }, { right: 3, total: 5 })).toEqual({ right: 4, total: 5 });
    expect(betterScore({ right: 4, total: 5 }, { right: 5, total: 5 })).toEqual({ right: 5, total: 5 });
  });

  it('replaces a saved quiz instead of duplicating it, and spots identical content', () => {
    const a = own(); const b = own();
    expect(upsert([a, b], { ...b, title: 'B2' }).map((q) => q.title)).toEqual(['B2', a.title]);
    expect(findSame([a], b)).toBe(a);
    expect(findSame([a], { ...b, title: 'x' })).toBeUndefined();
  });

  it('makes a title from the first line', () => {
    expect(titleOf('\n  Tea\nmore')).toBe('Tea');
    expect(titleOf('   ')).toBe('Untitled quiz');
    expect(titleOf('word '.repeat(40)).length).toBeLessThanOrEqual(71);
  });
});

describe('readQuiz', () => {
  it('skips broken questions, repairs ids and ignores an impossible score', () => {
    const q = sample.questions[0]!;
    const r = readQuiz({ source: 'Some text', questions: [q, q, null, { question: 'x' }], best: { right: 9, total: 5 } })!;
    expect(r.skipped).toBe(2);
    expect(new Set(r.quiz.questions.map((x) => x.id)).size).toBe(2);
    expect(r.quiz.best).toBeNull();
    expect(r.quiz.title).toBe('Some text');
  });
  it('returns null for anything that is not a quiz', () => {
    for (const bad of [null, 3, 'x', [], {}, { questions: 'x' }]) expect(readQuiz(bad)).toBeNull();
  });
});
