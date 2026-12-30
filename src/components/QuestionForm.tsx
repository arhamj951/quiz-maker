import { useId, useState } from 'react';
import type { Item } from '../lib/doc';
import { checkQuote, findFault, tidy, type Fault } from '../lib/quiz';

const FIX: Record<Fault, string> = {
  'no question text': 'Write the question.',
  'needs exactly 4 options': 'Fill in all four options.',
  'two options are the same': 'Two options say the same thing. Change one of them.',
  'answer is not one of the options': 'Choose the correct answer.',
  'uses "all/none of the above"': 'Replace the “all of the above” or “none of the above” option.',
};
const QUOTE = {
  found: 'Verified: this quote is in the article.',
  short: 'Not verified: use at least three words from the article.',
  missing: "Not verified: this quote isn't in the article.",
};

interface Props { item: Item; source: string; onQuote: (quote: string | null) => void; onSave: (item: Item) => void; onCancel: () => void }

export function QuestionForm({ item, source, onQuote, onSave, onCancel }: Props) {
  const [q, setQ] = useState(item);
  const [problem, setProblem] = useState<string | null>(null);
  const group = useId();
  const check = checkQuote(source, q.evidence);
  const set = (patch: Partial<Item>) => { setQ({ ...q, ...patch }); setProblem(null); };
  const setEvidence = (evidence: string) => { set({ evidence }); onQuote(evidence); };

  return (
    <form className="form" onSubmit={(e) => {
      e.preventDefault();
      const fault = findFault(q);
      if (fault) setProblem(FIX[fault]); else onSave({ ...tidy(q), id: q.id });
    }}>
      <label className="field">Question
        <textarea rows={2} autoFocus value={q.question} onFocus={() => onQuote(q.evidence)} onChange={(e) => set({ question: e.target.value })} />
      </label>
      <fieldset>
        <legend>Options. Select the correct one.</legend>
        {q.options.map((o, i) => (
          <div className="option-edit" key={i}>
            <label><input type="radio" name={group} checked={q.answer === i} aria-label={`Option ${i + 1} is correct`} onChange={() => set({ answer: i })} /></label>
            <input aria-label={`Option ${i + 1}`} value={o} onChange={(e) => set({ options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} />
          </div>
        ))}
      </fieldset>
      <label className="field">Quote from the article that proves it
        <textarea rows={2} value={q.evidence} aria-describedby={`${group}-check`} onFocus={() => onQuote(q.evidence)} onChange={(e) => setEvidence(e.target.value)} />
      </label>
      <p id={`${group}-check`} role="status" className={check === 'found' ? 'right-text' : 'wrong-text'}>{QUOTE[check]}</p>
      {/* preventDefault keeps the text selection alive while the button is pressed. */}
      <button type="button" className="btn" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => {
        const picked = window.getSelection()?.toString().trim();
        if (picked) setEvidence(picked.replace(/\s+/g, ' '));
        else setProblem('Select some text in the article first, then press the button.');
      }}>Use the text selected in the article</button>
      <label className="field">Explanation (optional)
        <input value={q.why} onChange={(e) => set({ why: e.target.value })} />
      </label>
      {problem && <p className="wrong-text" role="alert">{problem}</p>}
      <div className="row">
        <button className="btn main">Save question</button>
        <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
