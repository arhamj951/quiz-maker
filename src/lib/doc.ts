import { checkQuote, findFault, MAX_SOURCE, tidy, type Question } from './quiz';

export interface Item extends Question { id: string }
export interface Score { right: number; total: number }

/** A quiz together with the article it was written from. */
export interface Quiz {
  id: string;
  title: string;
  source: string;
  questions: Item[];
  best: Score | null;
}

export const MAX_QUESTIONS = 50;
export const newId = () => Math.random().toString(36).slice(2, 12);
export const isSample = (id: string) => id.startsWith('sample-');

export function titleOf(source: string): string {
  const line = source.trim().split('\n')[0]!.trim();
  if (!line) return 'Untitled quiz';
  return line.length <= 70 ? line : `${line.slice(0, 70).replace(/\s\S*$/, '')}…`;
}

export const newQuiz = (source: string, questions: Question[]): Quiz => ({
  id: newId(), title: titleOf(source), source, best: null, questions: questions.map((q) => ({ ...q, id: newId() })),
});

export const verifiedCount = (source: string, questions: Question[]) =>
  questions.filter((q) => checkQuote(source, q.evidence) === 'found').length;

/** A best score only makes sense while the questions, options and answers it was earned on are unchanged. */
function sameTest(a: Item[], b: Item[]) {
  const key = (qs: Item[]) => JSON.stringify(qs.map((q) => [q.id, q.question, q.options, q.answer]).sort((x, y) => (x[0]! < y[0]! ? -1 : 1)));
  return a === b || key(a) === key(b);
}

/** Apply an edit. Editing a sample turns it into the user's own copy, so the sample itself stays as it was. */
export function editQuiz(quiz: Quiz, patch: Partial<Pick<Quiz, 'title' | 'source' | 'questions'>>): Quiz {
  const next = { ...quiz, ...patch, id: isSample(quiz.id) ? newId() : quiz.id };
  return sameTest(quiz.questions, next.questions) ? next : { ...next, best: null };
}

export const putQuestion = (list: Item[], item: Item): Item[] =>
  list.some((q) => q.id === item.id) ? list.map((q) => (q.id === item.id ? item : q)) : [...list, item];

export const removeQuestion = (list: Item[], id: string) => list.filter((q) => q.id !== id);

export function moveQuestion(list: Item[], id: string, by: -1 | 1): Item[] {
  const from = list.findIndex((q) => q.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

export function betterScore(best: Score | null, now: Score): Score {
  return best && best.right / best.total >= now.right / now.total ? best : now;
}

/** Put a quiz at the top of the saved list, replacing its older version. */
export const upsert = (library: Quiz[], quiz: Quiz) => [quiz, ...library.filter((q) => q.id !== quiz.id)];

const content = (q: Quiz) => JSON.stringify([q.title, q.source, q.questions.map(tidy)]);
export const findSame = (library: Quiz[], quiz: Quiz) => library.find((q) => content(q) === content(quiz));

/**
 * Read a quiz from something we didn't just make: a file, a link or old saved data.
 * Broken questions are skipped and counted. Unproven quotes are kept, and shown as not verified.
 */
export function readQuiz(raw: unknown): { quiz: Quiz; skipped: number } | null {
  const r = raw as Partial<Record<keyof Quiz, unknown>> | null;
  if (typeof r !== 'object' || r === null || !Array.isArray(r.questions)) return null;
  const source = typeof r.source === 'string' ? r.source.slice(0, MAX_SOURCE) : '';
  const questions: Item[] = [];
  const ids = new Set<string>();
  for (const q of r.questions as (Partial<Item> | null)[]) {
    if (questions.length >= MAX_QUESTIONS) break;
    if (findFault(q)) continue;
    const id = typeof q!.id === 'string' && q!.id && !ids.has(q!.id) ? q!.id : newId();
    ids.add(id);
    questions.push({ ...tidy(q as Question), id });
  }
  const b = r.best as Partial<Score> | null | undefined;
  const okBest = Number.isInteger(b?.right) && Number.isInteger(b?.total) && b!.right! >= 0 && b!.total! > 0 && b!.right! <= b!.total!;
  return {
    quiz: {
      id: typeof r.id === 'string' && r.id ? r.id : newId(),
      title: typeof r.title === 'string' && r.title.trim() ? r.title.trim().slice(0, 120) : titleOf(source),
      source,
      questions,
      best: okBest ? { right: b!.right!, total: b!.total! } : null,
    },
    skipped: r.questions.length - questions.length,
  };
}
