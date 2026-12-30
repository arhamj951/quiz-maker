import { checkQuote, excerpt } from '../lib/quiz';

export function Verified({ source, quote }: { source: string; quote: string }) {
  const ok = checkQuote(source, quote) === 'found';
  return <span className={`badge ${ok ? 'ok' : 'bad'}`}>{ok ? 'Verified' : 'Not verified'}</span>;
}

/** The quote shown in its place in the article, or a plain statement that it isn't there. */
export function Proof({ source, quote }: { source: string; quote: string }) {
  const found = checkQuote(source, quote) === 'found' ? excerpt(source, quote) : null;
  if (!found) return <p className="proof">{quote ? `This answer is not verified. Its quote isn't in the article: “${quote}”` : 'This answer is not verified, because it has no quote from the article.'}</p>;
  return <blockquote className="proof">{found.before}<mark>{found.match}</mark>{found.after}</blockquote>;
}
