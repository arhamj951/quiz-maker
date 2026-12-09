import { useMemo, useRef, useState } from 'react';
import { locate, MAX_SOURCE, type Level, type QuizResult } from './lib/quiz';
import { makeQuiz } from './ai';
import { SAMPLE } from './sample';

const REPO = 'https://github.com/arhamj951/quiz-maker';
type Status = { state: 'idle' } | { state: 'making' } | { state: 'error'; message: string } | { state: 'ready'; quiz: QuizResult };

export function App() {
  const [source, setSource] = useState(SAMPLE);
  const [count, setCount] = useState(5);
  const [level, setLevel] = useState<Level>('medium');
  const [status, setStatus] = useState<Status>({ state: 'idle' });
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);

  const quiz = status.state === 'ready' ? status.quiz : null;
  const tooShort = source.trim().split(/\s+/).length < 60;

  async function generate() {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 60_000);
    setStatus({ state: 'making' }); setPicks({}); setChecked(false); setFocus(null);
    try {
      const result = await makeQuiz(source, count, level, ctrl.signal);
      setStatus(result.questions.length
        ? { state: 'ready', quiz: result }
        : { state: 'error', message: "The AI's questions didn't pass the checks this time. Try again, or use a longer text." });
    } catch (e) {
      if (ctrl.signal.aborted && abort.current !== ctrl) return;
      console.warn('Quiz Maker: AI unavailable', e);
      setStatus({ state: 'error', message: "The AI didn't return a usable quiz. Try again in a moment." });
    } finally { clearTimeout(timer); }
  }

  const score = quiz ? quiz.questions.filter((q, i) => picks[i] === q.answer).length : 0;
  const answered = quiz ? Object.keys(picks).length : 0;

  const highlight = useMemo(() => {
    if (!quiz || focus === null) return null;
    return locate(source, quiz.questions[focus]!.evidence);
  }, [quiz, focus, source]);

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Quiz Maker</h1>
          <p className="lede">Paste any article and get a multiple-choice quiz about it. Every answer comes with a quote from the text, and questions whose quote can't be found in the text are thrown out before you see them.</p>
        </div>
        <nav className="top-links"><a className="ghost" href={REPO}>Code on GitHub</a></nav>
      </header>

      <main className="grid">
        <section className="panel" aria-labelledby="src-h">
          <div className="panel-head">
            <h2 id="src-h">Article</h2>
            <span className="tag">{source.length.toLocaleString()} / {MAX_SOURCE.toLocaleString()} characters</span>
          </div>
          {quiz && focus !== null ? (
            <div className="reader" aria-live="polite">
              {highlight ? <>{source.slice(0, highlight[0])}<mark ref={(m) => m?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>{source.slice(highlight[0], highlight[1])}</mark>{source.slice(highlight[1])}</> : source}
              <button className="ghost small" onClick={() => setFocus(null)}>Back to editing</button>
            </div>
          ) : (
            <textarea className="source" aria-label="Article text" value={source} maxLength={MAX_SOURCE} onChange={(e) => setSource(e.target.value)} />
          )}
          <div className="controls">
            <label className="field inline">
              <span>Questions</span>
              <select value={count} onChange={(e) => setCount(Number(e.target.value))}>{[3, 4, 5, 6, 8].map((n) => <option key={n}>{n}</option>)}</select>
            </label>
            <div className="seg" role="radiogroup" aria-label="Difficulty">
              {(['easy', 'medium', 'hard'] as Level[]).map((l) => (
                <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => setLevel(l)}>{l[0]!.toUpperCase() + l.slice(1)}</button>
              ))}
            </div>
            <button className="primary" onClick={generate} disabled={status.state === 'making' || tooShort}>
              {status.state === 'making' ? 'Writing questions…' : quiz ? 'Make a new quiz' : 'Make the quiz'}
            </button>
          </div>
          {tooShort && <p className="hint">Paste at least a few paragraphs so there's enough to ask about.</p>}
        </section>

        <section className="panel quiz" aria-labelledby="quiz-h" aria-live="polite">
          <div className="panel-head">
            <h2 id="quiz-h">Quiz</h2>
            {quiz && <span className="tag">{checked ? `You got ${score} of ${quiz.questions.length}` : `${answered} of ${quiz.questions.length} answered`}</span>}
          </div>

          {status.state === 'idle' && <p className="empty">Use the sample article or paste your own, then press Make the quiz.</p>}
          {status.state === 'making' && <p className="empty">Reading the article and writing questions. This takes about 20 seconds.</p>}
          {status.state === 'error' && <p className="error">{status.message}</p>}

          {quiz && (
            <>
              <ol className="questions">
                {quiz.questions.map((q, i) => (
                  <li key={i} className="q">
                    <p className="q-text">{q.question}</p>
                    <div className="options" role="radiogroup" aria-label={q.question}>
                      {q.options.map((o, j) => {
                        const state = !checked ? (picks[i] === j ? 'picked' : '') : j === q.answer ? 'right' : picks[i] === j ? 'wrong' : '';
                        return (
                          <button key={j} role="radio" aria-checked={picks[i] === j} className={`opt ${state}`} disabled={checked} onClick={() => setPicks((p) => ({ ...p, [i]: j }))}>
                            {o}
                            {state === 'right' && <span className="badge">Correct</span>}
                            {state === 'wrong' && <span className="badge">Your answer</span>}
                          </button>
                        );
                      })}
                    </div>
                    {checked && (
                      <div className="explain">
                        <blockquote>“{q.evidence}”</blockquote>
                        {q.why && <p>{q.why}</p>}
                        <button className="link" onClick={() => setFocus(i)}>Show this in the article</button>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
              <div className="actions">
                {!checked
                  ? <button className="primary" onClick={() => setChecked(true)} disabled={answered < quiz.questions.length}>Check my answers</button>
                  : <button className="secondary" onClick={() => { setPicks({}); setChecked(false); setFocus(null); }}>Try again</button>}
              </div>
              {quiz.dropped.length > 0 && (
                <details className="dropped">
                  <summary>{quiz.dropped.length} {quiz.dropped.length === 1 ? 'question was' : 'questions were'} thrown out by the checks</summary>
                  <ul>{quiz.dropped.map((d, i) => <li key={i}><span>{d.question}</span> <em>{d.reason}</em></li>)}</ul>
                </details>
              )}
            </>
          )}
        </section>
      </main>

      <footer className="foot">Built by <a href="https://arhamj951.github.io/">Arham Jamshaid</a>. AI writes the questions; code checks every one against the text.</footer>
    </div>
  );
}
