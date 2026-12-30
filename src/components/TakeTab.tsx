import { useEffect, useRef, type RefObject } from 'react';
import type { Quiz } from '../lib/doc';
import type { QuizResult } from '../lib/quiz';
import { currentQuestion, scoreRun, type Run } from '../lib/run';
import { Proof } from './Proof';
import { Results } from './Results';

interface Props {
  quiz: Quiz | null;
  run: Run;
  dropped: QuizResult['dropped'];
  active: boolean;
  wantFocus: RefObject<boolean>;
  hideArticle: boolean;
  onHideArticle: (hide: boolean) => void;
  onPick: (option: number) => void;
  onNext: () => void;
  onRestart: (missedOnly: boolean) => void;
  onShow: ((quote: string) => void) | undefined;
  onEdit: () => void;
}

export function TakeTab(p: Props) {
  const { quiz, run, wantFocus, active, onPick } = p;
  const heading = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const q = quiz ? currentQuestion(run, quiz.questions) : undefined;
  const pick = q ? run.picks[q.id] : undefined;
  const answered = pick !== undefined;

  useEffect(() => {
    if (!wantFocus.current || !active) return;
    wantFocus.current = false;
    heading.current?.focus();
  }, [run, active, wantFocus]);

  useEffect(() => {
    if (!q || answered || !active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-4]$/.test(e.key)) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, select')) return;
      e.preventDefault();
      choose(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Once answered, Enter should go on to the next question.
  const justPicked = useRef(false);
  const choose = (option: number) => { justPicked.current = true; onPick(option); };
  useEffect(() => {
    if (answered && justPicked.current) nextButton.current?.focus();
    justPicked.current = false;
  }, [answered, q?.id]);

  if (!quiz) return <p className="empty">Paste an article, then make a quiz with AI or write the questions yourself. The samples come with a quiz ready to take.</p>;
  if (!run.order.length) {
    return (
      <div className="empty">
        <p>This quiz has no questions yet.</p>
        <button className="btn main" onClick={p.onEdit}>Write a question</button>
      </div>
    );
  }

  const right = scoreRun(run, quiz.questions).right;
  const last = run.at + 1 === run.order.length;
  const correct = q && pick === q.answer;

  return (
    <>
      {!q
        ? <Results quiz={quiz} run={run} heading={heading} onRestart={p.onRestart} onShow={p.onShow} />
        : (
          <>
            <div className="progress">
              <p><strong>Question {run.at + 1} of {run.order.length}</strong> <span className="faint">{run.retry ? 'The ones you missed' : `${right} right so far`}</span></p>
              <div className="steps" aria-hidden="true">
                {run.order.map((id, i) => {
                  const chosen = run.picks[id];
                  const state = chosen === undefined ? (i === run.at ? 'now' : '') : chosen === quiz.questions.find((x) => x.id === id)?.answer ? 'right' : 'wrong';
                  return <i key={id} className={state} />;
                })}
              </div>
            </div>
            <div className="step" key={q.id}>
              <h3 ref={heading} tabIndex={-1}>{q.question}</h3>
              <div className="options" role="group" aria-label="Answers">
                {q.options.map((o, j) => {
                  const state = !answered ? '' : j === q.answer ? 'right' : j === pick ? 'wrong' : 'other';
                  return (
                    <button key={j} className={`opt ${state}`} disabled={answered} onClick={() => choose(j)}>
                      <kbd>{j + 1}</kbd><span>{o}</span>
                      {state === 'right' && <em>{correct ? 'Your answer, correct' : 'Correct answer'}</em>}
                      {state === 'wrong' && <em>Your answer</em>}
                    </button>
                  );
                })}
              </div>
            </div>
            <div role="status">
              {answered && (
                <div className="feedback">
                  <p><strong className={correct ? 'right-text' : 'wrong-text'}>{correct ? 'Correct.' : 'Not quite.'}</strong> {q.why}</p>
                  <Proof source={quiz.source} quote={q.evidence} />
                </div>
              )}
            </div>
            <div className="row take-foot">
              {answered
                // Ignore a held-down Enter, or it would skip straight past the feedback.
                ? <button ref={nextButton} className="btn main" onKeyDown={(e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }} onClick={p.onNext}>{last ? 'See your score' : 'Next question'}</button>
                : <p className="faint keys">Press 1 to 4 to answer, then Enter to go on.</p>}
              <label className="check"><input type="checkbox" checked={p.hideArticle} onChange={(e) => p.onHideArticle(e.target.checked)} />Hide the article until I answer</label>
            </div>
          </>
        )}
      {p.dropped.length > 0 && (
        <details className="dropped">
          <summary>{p.dropped.length} {p.dropped.length === 1 ? 'question was' : 'questions were'} thrown out by the checks</summary>
          <ul>{p.dropped.map((d, i) => <li key={i}>{d.question} <span className="wrong-text">Reason: {d.reason}.</span></li>)}</ul>
        </details>
      )}
    </>
  );
}
