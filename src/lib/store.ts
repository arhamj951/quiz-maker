import { readQuiz, type Quiz } from './doc';
import { MAX_SOURCE } from './quiz';

export const LIBRARY_KEY = 'quiz-maker:saved';
export const DESK_KEY = 'quiz-maker:open';

/** What is open right now: a quiz, plus the article text if it is being edited. */
export interface Desk { quiz: Quiz | null; draft: string | null }

const parse = (text: string | null): unknown => {
  try { return text ? JSON.parse(text) : null; } catch { return null; }
};

export function readLibrary(text: string | null): Quiz[] {
  const raw = parse(text);
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw.flatMap((r) => {
    const quiz = readQuiz(r)?.quiz;
    if (!quiz || seen.has(quiz.id)) return [];
    seen.add(quiz.id);
    return [quiz];
  });
}

export function readDesk(text: string | null): Desk | null {
  const raw = parse(text) as { quiz?: unknown; draft?: unknown } | null;
  if (typeof raw !== 'object' || raw === null) return null;
  const quiz = readQuiz(raw.quiz)?.quiz ?? null;
  const draft = typeof raw.draft === 'string' ? raw.draft.slice(0, MAX_SOURCE) : null;
  return quiz || draft !== null ? { quiz, draft } : null;
}

export function load(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

/** False when the browser is blocking storage or it is full. */
export function save(key: string, value: unknown): boolean {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
