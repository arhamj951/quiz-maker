import { newId, readQuiz, type Quiz } from './doc';
import { tidy } from './quiz';

/** Longer links than this are refused; past LONG_LINK some chat apps start cutting them. */
export const MAX_HASH = 30_000;
export const LONG_LINK = 4_000;
const MAX_UNPACKED = 500_000;

type Bytes = Uint8Array<ArrayBuffer>;

async function through(bytes: Bytes, stream: CompressionStream | DecompressionStream, limit = Infinity): Promise<Bytes> {
  const reader = (new Blob([bytes]).stream() as ReadableStream).pipeThrough(stream as ReadableWritablePair<Uint8Array, Uint8Array>).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { await reader.cancel(); throw new Error('unpacks to too much data'); }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

const toBase64Url = (bytes: Bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromBase64Url = (s: string): Bytes => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Pack the whole quiz, article included, into a URL hash. Returns null when it won't fit in a sensible link. */
export async function toHash(quiz: Quiz): Promise<string | null> {
  const packed = [quiz.title, quiz.source, quiz.questions.map(tidy).map((q) => [q.question, q.options, q.answer, q.why, q.evidence])];
  const bytes = new TextEncoder().encode(JSON.stringify(packed)) as Bytes;
  const zip = typeof CompressionStream !== 'undefined';
  const hash = `#q=${zip ? 1 : 0}.${toBase64Url(zip ? await through(bytes, new CompressionStream('deflate-raw')) : bytes)}`;
  return hash.length > MAX_HASH ? null : hash;
}

export const isShareHash = (hash: string) => hash.startsWith('#q=');

/** Read a quiz back from a link. Throws if the link is cut short, damaged or not ours. */
export async function fromHash(hash: string): Promise<Quiz> {
  const m = /^#q=([01])\.([\w-]+)$/.exec(hash);
  if (!m || hash.length > MAX_HASH) throw new Error('not a quiz link');
  const data = fromBase64Url(m[2]!);
  const bytes = m[1] === '1' ? await through(data, new DecompressionStream('deflate-raw'), MAX_UNPACKED) : data;
  const raw: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!Array.isArray(raw) || !Array.isArray(raw[2])) throw new Error('not a quiz');
  const questions = raw[2].map((q: unknown) => (Array.isArray(q) ? { question: q[0], options: q[1], answer: q[2], why: q[3], evidence: q[4] } : null));
  const quiz = readQuiz({ title: raw[0], source: raw[1], questions })?.quiz;
  if (!quiz?.questions.length) throw new Error('no usable questions');
  return { ...quiz, id: newId() };
}
