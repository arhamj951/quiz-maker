import { buildQuizPrompt, QUIZ_SCHEMA, validateQuiz, type Level, type QuizResult } from './lib/quiz';

/** Free Cloudflare Workers AI endpoint (see /worker). Override with VITE_AI_URL. */
export const AI_URL: string = import.meta.env.VITE_AI_URL ?? 'https://quiz-maker.arhamj951.workers.dev';

const parse = (text: string): unknown => {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('reply was not JSON');
  return JSON.parse(text.slice(start, end + 1));
};

export async function makeQuiz(source: string, count: number, level: Level, signal: AbortSignal): Promise<QuizResult> {
  // Ask for a couple of spares, since questions that fail the checks are dropped.
  const ask = count + 2;
  const { system, user } = buildQuizPrompt(source, ask, level);
  // JSON mode needs a minimum, or the model may return an empty list.
  const schema = structuredClone(QUIZ_SCHEMA) as typeof QUIZ_SCHEMA & { properties: { questions: { minItems?: number } } };
  schema.properties.questions.minItems = ask;
  const res = await fetch(AI_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ system, user, schema }),
    signal,
  });
  if (!res.ok) throw new Error(`AI service returned ${res.status}`);
  const { text } = (await res.json()) as { text?: string };
  if (!text) throw new Error('AI service returned no text');
  return validateQuiz(parse(text), source, count);
}
