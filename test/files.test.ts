import { describe, expect, it } from 'vitest';
import { newQuiz } from '../src/lib/doc';
import { fileName, fromJson, toCsv, toJson, toMarkdown } from '../src/lib/files';
import { fromHash, MAX_HASH, toHash } from '../src/lib/share';
import { readDesk, readLibrary } from '../src/lib/store';
import { SAMPLES } from '../src/samples';

const quiz = SAMPLES[1]!.quiz;
const plain = (q: typeof quiz) => ({ title: q.title, source: q.source, questions: q.questions.map(({ id: _, ...rest }) => rest) });

describe('quiz files', () => {
  it('survives a round trip through JSON as a new quiz', () => {
    const { quiz: back, skipped } = fromJson(toJson(quiz));
    expect(plain(back)).toEqual(plain(quiz));
    expect(skipped).toBe(0);
    expect(back.id).not.toBe(quiz.id);
  });

  it('explains files it cannot open', () => {
    expect(() => fromJson('nope')).toThrow("isn't valid JSON");
    expect(() => fromJson('[1]')).toThrow("doesn't have a quiz");
    expect(() => fromJson('{"questions":[{}]}')).toThrow('None of the questions');
  });

  it('writes Markdown with the answers at the end and special characters escaped', () => {
    const text = toMarkdown(newQuiz('Short text', [{ question: 'What is *this*?', options: ['a', 'b_c', 'd', 'e'], answer: 1, why: '', evidence: 'not in there' }]));
    expect(text).toContain('1. What is \\*this\\*?\n   - A) a\n   - B) b\\_c');
    expect(text.indexOf('**B) b\\_c**')).toBeGreaterThan(text.indexOf('## Answers'));
    expect(text).toContain('quote not verified');
  });

  it('writes CSV that spreadsheets open safely', () => {
    const csv = toCsv(newQuiz('Short text here', [{ question: 'Say "hi", ok?', options: ['=1+1', '-5°C', '+cmd|x', '@a'], answer: 1, why: 'x\ny', evidence: 'short text here' }]));
    const [head, ...rest] = csv.split('\r\n');
    expect(head!.split(',')).toHaveLength(9);
    expect(rest.join('\r\n')).toBe(`"Say ""hi"", ok?",'=1+1,-5°C,'+cmd|x,'@a,B,"x\ny",short text here,Yes\r\n`);
  });

  it('makes safe file names', () => {
    expect(fileName('Why the sea has tides?', 'csv')).toBe('why-the-sea-has-tides.csv');
    expect(fileName('../..', 'md')).toBe('quiz.md');
  });
});

describe('share links', () => {
  it('holds the whole quiz, including other alphabets', async () => {
    const q = { ...quiz, title: 'مد و جزر 🌊' };
    const hash = (await toHash(q))!;
    expect(hash).toMatch(/^#q=1\.[\w-]+$/);
    expect(plain(await fromHash(hash))).toEqual(plain(q));
  });

  it('rejects links that are cut short, damaged or something else', async () => {
    const hash = (await toHash(quiz))!;
    for (const bad of [hash.slice(0, -40), hash.slice(0, 60), `${hash.slice(0, 50)}AAAA${hash.slice(54)}`, '#q=', '#q=1.', '#q=1.!!!', '#q=9.abc', '#q=0.W10', '#other']) {
      await expect(fromHash(bad)).rejects.toThrow();
    }
  });

  it('refuses to build a link that is too long', async () => {
    let n = 1;
    const noise = Array.from({ length: 12_000 }, () => String.fromCodePoint(0x4e00 + ((n = (n * 48271) % 2147483647) % 20000))).join('');
    expect(await toHash({ ...quiz, source: noise })).toBeNull();
    await expect(fromHash(`#q=1.${'A'.repeat(MAX_HASH)}`)).rejects.toThrow();
  });

  it('refuses a small link that unpacks to something huge', async () => {
    const hash = (await toHash({ ...quiz, source: 'a'.repeat(3_000_000) }))!;
    expect(hash.length).toBeLessThan(MAX_HASH);
    await expect(fromHash(hash)).rejects.toThrow('too much data');
  });
});

describe('saved data', () => {
  it('reads back what was saved', () => {
    const saved = { ...quiz, best: { right: 3, total: 5 } };
    expect(readLibrary(JSON.stringify([saved]))).toEqual([saved]);
    expect(readDesk(JSON.stringify({ quiz: saved, draft: 'abc' }))).toEqual({ quiz: saved, draft: 'abc' });
  });
  it('ignores damaged data', () => {
    expect(readLibrary('{oops')).toEqual([]);
    expect(readLibrary('{"a":1}')).toEqual([]);
    expect(readLibrary(JSON.stringify([null, 4, quiz, quiz]))).toHaveLength(1);
    for (const bad of [null, 'x', '4', '{}', '{"quiz":5}']) expect(readDesk(bad)).toBeNull();
  });
});
