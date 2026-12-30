import { useEffect, useRef, useState } from 'react';
import { verifiedCount, type Quiz } from '../lib/doc';
import { locate, MAX_SOURCE, type Level } from '../lib/quiz';
import { SAMPLES } from '../samples';

interface Props {
  /** Changes when a different article is opened. */
  session: number;
  quiz: Quiz | null;
  /** The text being edited, or null while reading. */
  draft: string | null;
  quote: string | null;
  jump: number;
  hidden: boolean;
  making: boolean;
  onSample: (quiz: Quiz) => void;
  onBlank: () => void;
  onDraft: (text: string) => void;
  onCancel: () => void;
  onKeepQuestions: () => void;
  onWriteOwn: () => void;
  onGenerate: (count: number, level: Level) => void;
  onStop: () => void;
}

const MIN_WORDS = 60;

export function ArticlePanel(p: Props) {
  const { quiz, draft, quote, making } = p;
  const [count, setCount] = useState(5);
  const [level, setLevel] = useState<Level>('medium');
  const [cut, setCut] = useState(false);
  const text = draft ?? quiz?.source ?? '';
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const tooShort = words < MIN_WORDS;
  const total = quiz?.questions.length ?? 0;

  return (
    <section className="panel article" aria-labelledby="src-h">
      <div className="panel-head">
        <h2 id="src-h">Article</h2>
        {draft === null
          ? <button className="btn quiet" disabled={making} onClick={() => { setCut(false); p.onDraft(text); }}>Edit article</button>
          : <span className="faint">{text.length.toLocaleString()} of {MAX_SOURCE.toLocaleString()} characters</span>}
      </div>
      <div className="row samples" role="group" aria-label="Choose an article">
        {SAMPLES.map((s) => (
          <button key={s.label} className="btn" aria-pressed={draft === null && quiz?.id === s.quiz.id} onClick={() => p.onSample(s.quiz)}>{s.label}</button>
        ))}
        <button className="btn" aria-pressed={!quiz} onClick={() => { setCut(false); p.onBlank(); }}>Paste your own</button>
      </div>

      {draft === null
        ? <Reader source={text} quote={quote} jump={p.jump} hidden={p.hidden} />
        : (
          <textarea
            key={p.session} className="reader" aria-label="Article text" placeholder="Paste an article here." autoFocus value={draft} readOnly={making}
            onChange={(e) => { setCut(e.target.value.length > MAX_SOURCE); p.onDraft(e.target.value.slice(0, MAX_SOURCE)); }}
          />
        )}

      {draft !== null && cut && <p className="hint">Only the first {MAX_SOURCE.toLocaleString()} characters were kept.</p>}
      {draft !== null && quiz && total > 0 && (
        <div className="keep">
          <p>{verifiedCount(draft, quiz.questions)} of {total} quotes in the current quiz are still in this text.</p>
          <div className="row">
            <button className="btn" disabled={making} onClick={p.onKeepQuestions}>Keep the current questions</button>
            <button className="btn quiet" disabled={making} onClick={p.onCancel}>Cancel</button>
          </div>
        </div>
      )}

      <div className="row controls">
        <label>Questions
          <select value={count} disabled={making} onChange={(e) => setCount(Number(e.target.value))}>{[3, 4, 5, 6, 8].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        <label>Difficulty
          <select value={level} disabled={making} onChange={(e) => setLevel(e.target.value as Level)}>
            <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
          </select>
        </label>
        {making
          ? <button className="btn" onClick={p.onStop}>Stop writing questions</button>
          : <button className={`btn ${draft !== null ? 'main' : ''}`} disabled={tooShort} onClick={() => p.onGenerate(count, level)}>{total ? 'Make a new quiz with AI' : 'Make a quiz with AI'}</button>}
        {draft !== null && !total && !making && <button className="btn quiet" disabled={!text.trim()} onClick={p.onWriteOwn}>Write questions yourself</button>}
      </div>
      {tooShort && <p className="hint">The AI needs at least {MIN_WORDS} words to ask about. This has {words}.</p>}
    </section>
  );
}

function Reader({ source, quote, jump, hidden }: { source: string; quote: string | null; jump: number; hidden: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLElement>(null);
  const span = quote && !hidden ? locate(source, quote) : null;
  const start = span?.[0];

  // Scroll the article itself, never the page.
  useEffect(() => {
    if (!box.current || !mark.current) return;
    const b = box.current.getBoundingClientRect();
    const m = mark.current.getBoundingClientRect();
    if (m.top >= b.top + 8 && m.bottom <= b.bottom - 8) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.current.scrollTo({ top: box.current.scrollTop + m.top - b.top - (b.height - m.height) / 2, behavior: calm ? 'auto' : 'smooth' });
  }, [start, source, jump]);

  if (hidden) return <div className="reader covered"><p>The article comes back once you answer.</p></div>;
  if (!source.trim()) return <div className="reader covered"><p>This quiz has no article, so its answers can't be verified.</p></div>;
  return (
    <div id="article-text" className="reader" ref={box} tabIndex={0} role="region" aria-label="Article text">
      {span ? <>{source.slice(0, span[0])}<mark key={span[0]} ref={mark}>{source.slice(span[0], span[1])}</mark>{source.slice(span[1])}</> : source}
    </div>
  );
}
