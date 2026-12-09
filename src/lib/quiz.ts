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

/** Lowercase, straighten quotes, drop punctuation and squash spaces, so quote checks survive small formatting differences. */
export const normalize = (s: string) =>
  s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\p{L}\p{N}\s']/gu, ' ').replace(/\s+/g, ' ').trim();

/**
 * Check every question the model wrote and keep only the ones we can trust:
 * well-formed, four distinct options, a valid answer, and evidence that really appears in the source.
 */
export function validateQuiz(raw: unknown, source: string, max: number): QuizResult {
  const out: QuizResult = { questions: [], dropped: [] };
  const list = (raw as { questions?: unknown })?.questions;
  if (!Array.isArray(list)) throw new Error('reply has no questions list');
  const haystack = normalize(source);
  const seen = new Set<string>();

  for (const item of list) {
    const q = item as Partial<Question>;
    const label = typeof q?.question === 'string' ? q.question : '(unreadable question)';
    const drop = (reason: string) => out.dropped.push({ question: label, reason });

    if (typeof q?.question !== 'string' || !q.question.trim()) { drop('no question text'); continue; }
    if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some((o) => typeof o !== 'string' || !o.trim())) { drop('needs exactly 4 options'); continue; }
    const options = q.options.map((o) => o.trim());
    if (new Set(options.map(normalize)).size !== 4) { drop('two options are the same'); continue; }
    if (!Number.isInteger(q.answer) || q.answer! < 0 || q.answer! > 3) { drop('answer is not one of the options'); continue; }
    if (options.some((o) => /\b(all|none) of the above\b/i.test(o))) { drop('uses "all/none of the above"'); continue; }
    const evidence = typeof q.evidence === 'string' ? q.evidence.trim().replace(/^["']|["']$/g, '') : '';
    const ev = normalize(evidence);
    if (ev.split(' ').length < 3 || !haystack.includes(ev)) { drop("its quote isn't in the text"); continue; }
    const key = normalize(q.question);
    if (seen.has(key)) { drop('duplicate question'); continue; }
    seen.add(key);

    out.questions.push({ question: q.question.trim(), options, answer: q.answer!, why: typeof q.why === 'string' ? q.why.trim() : '', evidence });
    if (out.questions.length >= max) break;
  }
  return out;
}

/** Find where a (normalised) quote sits in the original text, so it can be highlighted. */
export function locate(source: string, quote: string): [number, number] | null {
  const target = normalize(quote);
  if (!target) return null;
  // Map each character of the normalised source back to its original index.
  const map: number[] = [];
  let norm = '';
  let lastSpace = true;
  for (let i = 0; i < source.length; i++) {
    let ch = source[i]!.toLowerCase().replace(/[‘’]/, "'");
    if (!/[\p{L}\p{N}\s']/u.test(ch)) ch = ' ';
    if (/\s/.test(ch)) { if (lastSpace) continue; ch = ' '; lastSpace = true; } else lastSpace = false;
    norm += ch; map.push(i);
  }
  const at = norm.indexOf(target);
  if (at < 0) return null;
  return [map[at]!, map[at + target.length - 1]! + 1];
}
