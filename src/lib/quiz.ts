export type Level = 'easy' | 'medium' | 'hard';

export interface Question {
  question: string;
  options: string[];
  /** Index into options. */
  answer: number;
  /** Why the answer is right, in one sentence. */
  why: string;
  /** A short quote copied from the source that proves the answer. */
  evidence: string;
}

export interface QuizResult { questions: Question[]; dropped: { question: string; reason: string }[] }

export const MAX_SOURCE = 12_000;

export const QUIZ_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          answer: { type: 'integer' },
          why: { type: 'string' },
          evidence: { type: 'string' },
        },
        required: ['question', 'options', 'answer', 'why', 'evidence'],
      },
    },
  },
  required: ['questions'],
};

const LEVELS: Record<Level, string> = {
  easy: 'Ask about facts stated directly in the text.',
  medium: 'Mix direct facts with questions that need two parts of the text put together.',
  hard: 'Ask questions that need the reader to understand reasons, causes and consequences in the text, not just spot a phrase.',
};

export function buildQuizPrompt(source: string, count: number, level: Level) {
  const system = [
    'You write multiple-choice quizzes that check whether someone understood a text.',
    'Rules:',
    '- Use only the text you are given. Never use outside knowledge.',
    '- Each question has exactly 4 options and exactly one correct option.',
    '- Wrong options must be plausible but clearly wrong according to the text.',
    '- "answer" is the 0-based index of the correct option. Vary its position.',
    '- "evidence" is a short quote, copied word for word from the text, that proves the answer.',
    '- "why" explains the answer in one plain sentence.',
    `- ${LEVELS[level]}`,
    '- No "all of the above" or "none of the above".',
    'Return JSON only: {"questions": [{"question","options","answer","why","evidence"}]}.',
  ].join('\n');
  const user = `Write ${count} questions about this text.\n\n<text>\n${source.slice(0, MAX_SOURCE)}\n</text>`;
  return { system, user };
}

interface Indexed { text: string; map: number[] }

/** Lowercase, straighten quotes, drop punctuation and squash spaces, remembering where each kept character came from. */
function index(source: string): Indexed {
  const map: number[] = [];
  let text = '';
  let at = 0;
  for (const point of source) {
    const ch = point === '‘' || point === '’' ? "'" : point;
    if (/[\p{L}\p{N}']/u.test(ch)) {
      // Lowercasing can turn one character into two, so map every character it produces.
      const lower = ch.toLowerCase();
      text += lower;
      for (let i = 0; i < lower.length; i++) map.push(at);
    } else if (text && !text.endsWith(' ')) { text += ' '; map.push(at); }
    at += point.length;
  }
  return text.endsWith(' ') ? { text: text.slice(0, -1), map: map.slice(0, -1) } : { text, map };
}

// The same article is checked many times in a row, so keep the last one.
let last: { source: string; indexed: Indexed } | null = null;
const indexSource = (source: string) => (last?.source === source ? last : (last = { source, indexed: index(source) })).indexed;

export const normalize = (s: string) => index(s).text;

const isWordChar = (ch: string | undefined) => !!ch && /[\p{L}\p{N}]/u.test(ch);

/** Find where a quote sits in the original text, ignoring case, curly quotes and punctuation. Whole words only. */
export function locate(source: string, quote: string): [number, number] | null {
  const target = normalize(quote);
  if (!target) return null;
  const { text, map } = indexSource(source);
  for (let at = text.indexOf(target); at >= 0; at = text.indexOf(target, at + 1)) {
    const end = at + target.length;
    if (isWordChar(text[at - 1]) || isWordChar(text[end])) continue;
    const lastChar = map[end - 1]!;
    return [map[at]!, lastChar + String.fromCodePoint(source.codePointAt(lastChar)!).length];
  }
  return null;
}

export type QuoteCheck = 'found' | 'short' | 'missing';

/** A quote counts as proof only if it is at least three words long and really appears in the source. */
export function checkQuote(source: string, quote: string): QuoteCheck {
  if (normalize(quote).split(' ').length < 3) return 'short';
  return locate(source, quote) ? 'found' : 'missing';
}

/** The quote with a little of the text around it, cut at word breaks. */
export function excerpt(source: string, quote: string, pad = 90): { before: string; match: string; after: string } | null {
  const span = locate(source, quote);
  if (!span) return null;
  const [from, to] = span;
  const lineStart = source.lastIndexOf('\n', from - 1) + 1;
  const lineBreak = source.indexOf('\n', to);
  const lineEnd = lineBreak < 0 ? source.length : lineBreak;
  let before = source.slice(from === 0 ? 0 : lineStart, from);
  let after = source.slice(to, lineEnd);
  if (before.length > pad) before = `…${before.slice(-pad).replace(/^\S*\s/, '')}`;
  if (after.length > pad) after = `${after.slice(0, pad).replace(/\s\S*$/, '')}…`;
  return { before, match: source.slice(from, to), after };
}

export type Fault = 'no question text' | 'needs exactly 4 options' | 'two options are the same' | 'answer is not one of the options' | 'uses "all/none of the above"';

/** What is wrong with a question's shape, if anything. Says nothing about its quote. */
export function findFault(q: Partial<Question> | null | undefined): Fault | null {
  if (typeof q?.question !== 'string' || !q.question.trim()) return 'no question text';
  if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some((o) => typeof o !== 'string' || !o.trim())) return 'needs exactly 4 options';
  // Compare symbols too when there is nothing else to compare, so "+" and "-" count as different options.
  if (new Set(q.options.map((o) => normalize(o) || o.trim())).size !== 4) return 'two options are the same';
  if (!Number.isInteger(q.answer) || q.answer! < 0 || q.answer! > 3) return 'answer is not one of the options';
  if (q.options.some((o) => /\b(all|none) of the above\b/i.test(o))) return 'uses "all/none of the above"';
  return null;
}

/** Trim a question that has passed findFault. */
export const tidy = (q: Question): Question => ({
  question: q.question.trim(),
  options: q.options.map((o) => o.trim()),
  answer: q.answer,
  why: typeof q.why === 'string' ? q.why.trim() : '',
  evidence: typeof q.evidence === 'string' ? q.evidence.trim().replace(/^["'“‘]|["'”’]$/g, '') : '',
});

/**
 * Check every question the model wrote and keep only the ones we can trust:
 * well-formed, four distinct options, a valid answer, and evidence that really appears in the source.
 */
export function validateQuiz(raw: unknown, source: string, max: number): QuizResult {
  const out: QuizResult = { questions: [], dropped: [] };
  const list = (raw as { questions?: unknown })?.questions;
  if (!Array.isArray(list)) throw new Error('reply has no questions list');
  const seen = new Set<string>();

  for (const item of list) {
    const q = item as Partial<Question> | null;
    const label = typeof q?.question === 'string' && q.question.trim() ? q.question : '(unreadable question)';
    const drop = (reason: string) => out.dropped.push({ question: label, reason });

    const fault = findFault(q);
    if (fault) { drop(fault); continue; }
    const clean = tidy(q as Question);
    if (checkQuote(source, clean.evidence) !== 'found') { drop("its quote isn't in the text"); continue; }
    const key = normalize(clean.question);
    if (seen.has(key)) { drop('duplicate question'); continue; }
    seen.add(key);

    out.questions.push(clean);
    if (out.questions.length >= max) break;
  }
  return out;
}
