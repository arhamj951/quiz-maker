import type { RefObject } from 'react';
import type { Quiz } from '../lib/doc';
import { checkQuote } from '../lib/quiz';
import { askedQuestions, missedQuestions, scoreRun, type Run } from '../lib/run';

interface Props {
  quiz: Quiz;
  run: Run;
  heading: RefObject<HTMLHeadingElement | null>;
  onRestart: (missedOnly: boolean) => void;
  onShow: ((quote: string) => void) | undefined;
}

export function Results({ quiz, run, heading, onRestart, onShow }: Props) {
  const { right, total } = scoreRun(run, quiz.questions);
  const missed = missedQuestions(run, quiz.questions).length;

  function show(quote: string) {
    onShow?.(quote);
    // On a phone the article sits below the quiz, so go to it.
    const article = document.getElementById('article-text');
    article?.focus({ preventScroll: true });
    article?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <div className="step">
      <h3 className="score" ref={heading} tabIndex={-1}>You got {right} of {total}</h3>
      <p className="faint">
        {quiz.best && `Best score: ${quiz.best.right} of ${quiz.best.total}.`}
        {run.retry && " This round doesn't change your best score."}
      </p>
      <div className="row">
        {missed > 0 && <button className="btn main" onClick={() => onRestart(true)}>{missed === 1 ? 'Retry the one I missed' : `Retry the ${missed} I missed`}</button>}
        <button className={`btn ${missed ? '' : 'main'}`} onClick={() => onRestart(false)}>Take the whole quiz again</button>
      </div>
      <ol className="review">
        {askedQuestions(run, quiz.questions).map((q) => {
          const pick = run.picks[q.id]!;
          const ok = pick === q.answer;
          return (
            <li key={q.id}>
              <p><strong>{q.question}</strong></p>
              <p><span className={ok ? 'right-text' : 'wrong-text'}>{ok ? 'Correct:' : 'You said:'}</span> {q.options[pick]}</p>
              {!ok && <p><span className="right-text">Correct answer:</span> {q.options[q.answer]}</p>}
              {q.why && <p className="faint">{q.why}</p>}
              {checkQuote(quiz.source, q.evidence) !== 'found'
                ? <p className="faint">Not verified: its quote isn't in the article.</p>
                : onShow && <button className="btn quiet" onClick={() => show(q.evidence)}>Show the quote in the article</button>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
