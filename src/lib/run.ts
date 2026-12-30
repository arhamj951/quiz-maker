import type { Item, Score } from './doc';

/** One attempt at a quiz: the questions asked, the answers given, and where we are. */
export interface Run {
  order: string[];
  picks: Record<string, number>;
  at: number;
  done: boolean;
  /** True when only the missed questions are being asked, which doesn't count towards the best score. */
  retry: boolean;
}

export const startRun = (questions: Item[]): Run => ({ order: questions.map((q) => q.id), picks: {}, at: 0, done: false, retry: false });

const byId = (questions: Item[], id: string | undefined) => questions.find((q) => q.id === id);

export const currentQuestion = (run: Run, questions: Item[]) => (run.done ? undefined : byId(questions, run.order[run.at]));

export const askedQuestions = (run: Run, questions: Item[]) =>
  run.order.map((id) => byId(questions, id)).filter((q): q is Item => !!q);

/** The first answer to a question is final. */
export function answer(run: Run, option: number): Run {
  const id = run.order[run.at];
  if (run.done || id === undefined || run.picks[id] !== undefined) return run;
  return { ...run, picks: { ...run.picks, [id]: option } };
}

export function advance(run: Run): Run {
  const id = run.order[run.at];
  if (run.done || id === undefined || run.picks[id] === undefined) return run;
  return run.at + 1 >= run.order.length ? { ...run, done: true } : { ...run, at: run.at + 1 };
}

export const scoreRun = (run: Run, questions: Item[]): Score => ({
  right: askedQuestions(run, questions).filter((q) => run.picks[q.id] === q.answer).length,
  total: run.order.length,
});

export const missedQuestions = (run: Run, questions: Item[]) =>
  askedQuestions(run, questions).filter((q) => run.picks[q.id] !== undefined && run.picks[q.id] !== q.answer);

export const retryMissed = (run: Run, questions: Item[]): Run => ({ ...startRun(missedQuestions(run, questions)), retry: true });
