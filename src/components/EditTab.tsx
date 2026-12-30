import { useEffect, useRef, useState } from 'react';
import { MAX_QUESTIONS, moveQuestion, newId, putQuestion, removeQuestion, verifiedCount, type Item, type Quiz } from '../lib/doc';
import { Verified } from './Proof';
import { QuestionForm } from './QuestionForm';

interface Props {
  quiz: Quiz | null;
  onChange: (patch: Partial<Pick<Quiz, 'title' | 'questions'>>, note?: string) => void;
  onQuote: (quote: string | null) => void;
}

export function EditTab({ quiz, onChange, onQuote }: Props) {
  const [open, setOpen] = useState<string[]>([]);
  const [adding, setAdding] = useState<Item | null>(null);
  const [said, setSaid] = useState('');
  const summary = useRef<HTMLParagraphElement>(null);
  // Buttons lose focus when their row moves or its form closes, so remember which ones should have it.
  const refocus = useRef<string[]>([]);

  useEffect(() => {
    if (!refocus.current.length) return;
    const buttons = refocus.current.map((id) => document.getElementById(id) as HTMLButtonElement | null);
    refocus.current = [];
    (buttons.find((b) => b && !b.disabled) ?? summary.current)?.focus();
  });

  if (!quiz) return <p className="empty">There is no quiz to edit yet. Paste an article, then make a quiz with AI or write the questions yourself.</p>;
  const { questions, source } = quiz;

  const close = (id: string) => { refocus.current = [`edit-${id}`]; setOpen(open.filter((o) => o !== id)); onQuote(null); };
  const move = (q: Item, i: number, by: -1 | 1) => {
    refocus.current = by < 0 ? [`up-${q.id}`, `down-${q.id}`] : [`down-${q.id}`, `up-${q.id}`];
    onChange({ questions: moveQuestion(questions, q.id, by) });
    setSaid(`Moved to position ${i + 1 + by} of ${questions.length}`);
  };

  return (
    <div className="edit">
      <label className="field">Quiz title
        <input value={quiz.title} maxLength={120} onChange={(e) => onChange({ title: e.target.value })} />
      </label>
      <p ref={summary} tabIndex={-1}>{questions.length ? `${verifiedCount(source, questions)} of ${questions.length} questions have a quote that was found in the article.` : 'No questions yet.'}</p>
      <p className="sr" role="status">{said}</p>
      <ol className="rows">
        {questions.map((q, i) => (
          <li key={q.id}>
            {open.includes(q.id)
              ? <QuestionForm item={q} source={source} onQuote={onQuote} onCancel={() => close(q.id)} onSave={(item) => { close(q.id); onChange({ questions: putQuestion(questions, item) }); }} />
              : (
                <>
                  <div className="row-head"><span className="num">{i + 1}</span><p>{q.question}</p><Verified source={source} quote={q.evidence} /></div>
                  <div className="row tools">
                    <button id={`edit-${q.id}`} className="btn" aria-label={`Edit question ${i + 1}`} onClick={() => { setOpen([...open, q.id]); onQuote(q.evidence); }}>Edit</button>
                    <button id={`up-${q.id}`} className="btn quiet" aria-label={`Move question ${i + 1} up`} disabled={i === 0} onClick={() => move(q, i, -1)}>Move up</button>
                    <button id={`down-${q.id}`} className="btn quiet" aria-label={`Move question ${i + 1} down`} disabled={i === questions.length - 1} onClick={() => move(q, i, 1)}>Move down</button>
                    <button className="btn quiet danger" aria-label={`Delete question ${i + 1}`} onClick={() => {
                      refocus.current = ['none'];
                      onQuote(null);
                      onChange({ questions: removeQuestion(questions, q.id) }, `Deleted question ${i + 1}.`);
                    }}>Delete</button>
                  </div>
                </>
              )}
          </li>
        ))}
      </ol>
      {adding
        ? <QuestionForm item={adding} source={source} onQuote={onQuote} onCancel={() => { refocus.current = ['add-question']; setAdding(null); onQuote(null); }}
            onSave={(item) => { refocus.current = ['add-question']; setAdding(null); onQuote(null); onChange({ questions: putQuestion(questions, item) }); }} />
        : <button id="add-question" className="btn" disabled={questions.length >= MAX_QUESTIONS} onClick={() => setAdding({ id: newId(), question: '', options: ['', '', '', ''], answer: 0, why: '', evidence: '' })}>Add a question</button>}
    </div>
  );
}
