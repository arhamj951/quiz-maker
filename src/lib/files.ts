import { newId, readQuiz, type Quiz } from './doc';
import { checkQuote, tidy } from './quiz';

const LETTERS = ['A', 'B', 'C', 'D'];

export const fileName = (title: string, ext: string) =>
  `${title.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'quiz'}.${ext}`;

export const toJson = (quiz: Quiz) =>
  JSON.stringify({ app: 'quiz-maker', version: 1, title: quiz.title, source: quiz.source, questions: quiz.questions.map(tidy) }, null, 2);

const md = (s: string) => s.replace(/\s+/g, ' ').trim().replace(/[\\`*_[\]<>#|]/g, '\\$&');

/** Questions first and answers at the end, so the page can be printed or handed out. */
export function toMarkdown(quiz: Quiz): string {
  const questions = quiz.questions.map((q, i) =>
    `${i + 1}. ${md(q.question)}\n${q.options.map((o, j) => `   - ${LETTERS[j]}) ${md(o)}`).join('\n')}`);
  const answers = quiz.questions.map((q, i) => {
    const lines = [`${i + 1}. **${LETTERS[q.answer]}) ${md(q.options[q.answer]!)}**`];
    if (q.why) lines.push(`   ${md(q.why)}`);
    if (q.evidence) lines.push(`   > ${md(q.evidence)}${checkQuote(quiz.source, q.evidence) === 'found' ? '' : ' (quote not verified)'}`);
    return lines.join('\n\n');
  });
  return [`# ${md(quiz.title)}`, ...questions, '## Answers', ...answers].join('\n\n') + '\n';
}

/** Spreadsheets run cells that start like a formula, so make those plain text. Ordinary numbers such as -5 are left alone. */
function cell(value: string): string {
  const risky = /^[=+\-@\t\r]/.test(value) && !/^[+-]\d[\d.,]*\s?[%°\p{L}]*$/u.test(value);
  const safe = risky ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(quiz: Quiz): string {
  const head = ['Question', 'Option A', 'Option B', 'Option C', 'Option D', 'Correct option', 'Explanation', 'Quote', 'Quote verified'];
  const rows = quiz.questions.map((q) =>
    [q.question, ...q.options, LETTERS[q.answer]!, q.why, q.evidence, checkQuote(quiz.source, q.evidence) === 'found' ? 'Yes' : 'No']);
  return [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Open a quiz file. Throws an Error whose message can be shown as it is. */
export function fromJson(text: string): { quiz: Quiz; skipped: number } {
  let raw: unknown;
  try { raw = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error("That file isn't valid JSON. Choose a quiz file downloaded from this app."); }
  const read = readQuiz(raw);
  if (!read) throw new Error("That file doesn't have a quiz in it. Choose a quiz file downloaded from this app.");
  if (!read.quiz.questions.length) throw new Error('None of the questions in that file could be read.');
  // Always a new quiz, so a file can't overwrite one that is already saved.
  return { ...read, quiz: { ...read.quiz, id: newId(), best: null } };
}
